from __future__ import annotations

import os

import httpx


GITHUB_SEARCH_URL = "https://api.github.com/search/repositories"


def fetch_github_projects(
    query: str = "topic:ai-agent stars:>50 pushed:>2026-01-01",
    max_results: int = 50,
    client: httpx.Client | None = None,
) -> list[dict]:
    headers = {"Accept": "application/vnd.github+json"}
    token = os.getenv("GITHUB_TOKEN")
    if token:
        headers["Authorization"] = f"Bearer {token}"

    close_client = client is None
    client = client or httpx.Client(timeout=20.0)
    try:
        response = client.get(
            GITHUB_SEARCH_URL,
            params={"q": query, "sort": "updated", "order": "desc", "per_page": str(max_results)},
            headers=headers,
        )
        response.raise_for_status()
        return parse_github_search_response(response.json())
    finally:
        if close_client:
            client.close()


def parse_github_search_response(payload: dict) -> list[dict]:
    rows: list[dict] = []
    for repo in payload.get("items", []):
        full_name = repo.get("full_name")
        url = repo.get("html_url")
        if not full_name or not url:
            continue
        tags = list(repo.get("topics") or [])
        language = repo.get("language")
        if language and language not in tags:
            tags.append(language)
        rows.append(
            {
                "source_id": "source_github",
                "item_type": "project",
                "title": full_name,
                "url": url,
                "external_id": full_name,
                "published_at": normalize_timestamp(repo.get("updated_at")),
                "raw_summary": repo.get("description") or "No repository description provided.",
                "language": language or "unknown",
                "tags": tags,
                "stars": repo.get("stargazers_count", 0),
                "forks": repo.get("forks_count", 0),
            }
        )
    return rows


def normalize_timestamp(value: str | None) -> str | None:
    if not value:
        return None
    return value.replace(".000Z", "Z")

