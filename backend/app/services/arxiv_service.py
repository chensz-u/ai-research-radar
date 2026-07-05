from __future__ import annotations

import re
import urllib.parse
import xml.etree.ElementTree as ET

import httpx


ARXIV_API_URL = "https://export.arxiv.org/api/query"
ATOM_NS = {"atom": "http://www.w3.org/2005/Atom"}


def fetch_arxiv_papers(
    query: str = "cat:cs.AI OR cat:cs.CL OR cat:cs.CV OR cat:cs.LG",
    max_results: int = 50,
    client: httpx.Client | None = None,
) -> list[dict]:
    params = {
        "search_query": query,
        "start": "0",
        "max_results": str(max_results),
        "sortBy": "submittedDate",
        "sortOrder": "descending",
    }
    close_client = client is None
    client = client or httpx.Client(timeout=20.0)
    try:
        response = client.get(ARXIV_API_URL, params=params)
        response.raise_for_status()
        return parse_arxiv_feed(response.text)
    finally:
        if close_client:
            client.close()


def parse_arxiv_feed(xml_text: str) -> list[dict]:
    root = ET.fromstring(xml_text)
    rows: list[dict] = []
    for entry in root.findall("atom:entry", ATOM_NS):
        raw_id = text(entry, "atom:id")
        external_id = normalize_arxiv_id(raw_id)
        if not external_id:
            continue
        categories = [
            category.attrib["term"]
            for category in entry.findall("atom:category", ATOM_NS)
            if category.attrib.get("term")
        ]
        rows.append(
            {
                "source_id": "source_arxiv",
                "item_type": "paper",
                "title": compact_whitespace(text(entry, "atom:title")),
                "url": f"https://arxiv.org/abs/{external_id}",
                "external_id": external_id,
                "published_at": normalize_timestamp(text(entry, "atom:published")),
                "raw_summary": compact_whitespace(text(entry, "atom:summary")),
                "language": "en",
                "tags": categories,
            }
        )
    return rows


def text(entry: ET.Element, path: str) -> str:
    child = entry.find(path, ATOM_NS)
    return child.text.strip() if child is not None and child.text else ""


def normalize_arxiv_id(raw_id: str) -> str:
    match = re.search(r"(\d{4}\.\d{4,5})(?:v\d+)?", raw_id)
    return match.group(1) if match else ""


def normalize_timestamp(value: str) -> str:
    return value.replace(".000Z", "Z")


def compact_whitespace(value: str) -> str:
    return " ".join(value.split())


def build_query(keywords: list[str]) -> str:
    terms = [f'all:"{keyword}"' for keyword in keywords]
    return urllib.parse.unquote(" OR ".join(terms))

