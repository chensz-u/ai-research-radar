from __future__ import annotations

from datetime import datetime

import httpx

from app.services.incremental import collect_page


HF_MODELS_URL = "https://huggingface.co/api/models"


def fetch_hf_models(
    search: str = "multimodal",
    max_results: int = 30,
    client: httpx.Client | None = None,
    since: datetime | None = None,
) -> list[dict]:
    close_client = client is None
    client = client or httpx.Client(timeout=20.0)
    try:
        rows: list[dict] = []
        params = {"search": search, "limit": str(max_results), "sort": "lastModified", "direction": "-1"}
        url = httpx.URL(HF_MODELS_URL, params=params)
        seen: set[httpx.URL] = set()
        while len(seen) < 100 and url not in seen:
            seen.add(url)
            response = client.get(url)
            response.raise_for_status()
            payload = response.json()
            if not isinstance(payload, list):
                raise ValueError("invalid Hugging Face response")
            page = parse_hf_models_response(payload)
            if not collect_page(rows, page, since) or "next" not in response.links:
                return rows
            url = response.url.join(response.links["next"]["url"])
            if str(url.copy_with(query=None)) != HF_MODELS_URL:
                raise ValueError("unexpected Hugging Face page URL")
        raise ValueError("incomplete Hugging Face page range")
    finally:
        if close_client:
            client.close()


def parse_hf_models_response(payload: list[dict]) -> list[dict]:
    rows: list[dict] = []
    for model in payload:
        model_id = model.get("modelId") or model.get("id")
        if not model_id:
            continue
        tags = list(model.get("tags") or [])
        pipeline = model.get("pipeline_tag")
        if pipeline and pipeline not in tags:
            tags.append(pipeline)
        rows.append(
            {
                "source_id": "source_huggingface",
                "item_type": "model",
                "title": model_id,
                "url": f"https://huggingface.co/{model_id}",
                "external_id": model_id,
                "published_at": normalize_timestamp(model.get("lastModified")),
                "raw_summary": f"Hugging Face model for {pipeline or 'unspecified task'}.",
                "language": "en",
                "tags": tags,
            }
        )
    return rows


def normalize_timestamp(value: str | None) -> str | None:
    if not value:
        return None
    return value.replace(".000Z", "Z")

