from __future__ import annotations

import httpx


HF_MODELS_URL = "https://huggingface.co/api/models"


def fetch_hf_models(
    search: str = "multimodal",
    max_results: int = 30,
    client: httpx.Client | None = None,
) -> list[dict]:
    close_client = client is None
    client = client or httpx.Client(timeout=20.0)
    try:
        response = client.get(
            HF_MODELS_URL,
            params={"search": search, "limit": str(max_results), "sort": "lastModified", "direction": "-1"},
        )
        response.raise_for_status()
        return parse_hf_models_response(response.json())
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

