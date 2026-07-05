from datetime import date

from app.services.arxiv_service import parse_arxiv_feed
from app.services.github_service import parse_github_search_response
from app.services.hf_service import parse_hf_models_response


def test_parse_arxiv_feed_normalizes_papers():
    xml = """<?xml version="1.0" encoding="UTF-8"?>
    <feed xmlns="http://www.w3.org/2005/Atom">
      <entry>
        <id>http://arxiv.org/abs/2407.06581v1</id>
        <title>Vision Language Models Are Blind</title>
        <summary>Simple visual tasks expose VLM failures.</summary>
        <published>2024-07-08T00:00:00Z</published>
        <category term="cs.CV"/>
      </entry>
    </feed>
    """

    items = parse_arxiv_feed(xml)

    assert items == [
        {
            "source_id": "source_arxiv",
            "item_type": "paper",
            "title": "Vision Language Models Are Blind",
            "url": "https://arxiv.org/abs/2407.06581",
            "external_id": "2407.06581",
            "published_at": "2024-07-08T00:00:00Z",
            "raw_summary": "Simple visual tasks expose VLM failures.",
            "language": "en",
            "tags": ["cs.CV"],
        }
    ]


def test_parse_github_search_response_normalizes_projects():
    payload = {
        "items": [
            {
                "full_name": "example/agent-framework",
                "html_url": "https://github.com/example/agent-framework",
                "description": "Agent workflow framework",
                "updated_at": "2026-07-04T00:00:00Z",
                "language": "TypeScript",
                "stargazers_count": 1234,
                "forks_count": 88,
                "topics": ["ai-agent", "workflow"],
            }
        ]
    }

    items = parse_github_search_response(payload)

    assert items[0]["source_id"] == "source_github"
    assert items[0]["item_type"] == "project"
    assert items[0]["title"] == "example/agent-framework"
    assert items[0]["url"] == "https://github.com/example/agent-framework"
    assert items[0]["external_id"] == "example/agent-framework"
    assert items[0]["published_at"] == "2026-07-04T00:00:00Z"
    assert items[0]["language"] == "TypeScript"
    assert "ai-agent" in items[0]["tags"]


def test_parse_hf_models_response_normalizes_models():
    payload = [
        {
            "modelId": "Qwen/Qwen2.5-VL-7B-Instruct",
            "lastModified": "2026-07-04T00:00:00.000Z",
            "tags": ["vision-language", "multimodal"],
            "pipeline_tag": "image-text-to-text",
        }
    ]

    items = parse_hf_models_response(payload)

    assert items == [
        {
            "source_id": "source_huggingface",
            "item_type": "model",
            "title": "Qwen/Qwen2.5-VL-7B-Instruct",
            "url": "https://huggingface.co/Qwen/Qwen2.5-VL-7B-Instruct",
            "external_id": "Qwen/Qwen2.5-VL-7B-Instruct",
            "published_at": "2026-07-04T00:00:00Z",
            "raw_summary": "Hugging Face model for image-text-to-text.",
            "language": "en",
            "tags": ["vision-language", "multimodal", "image-text-to-text"],
        }
    ]


def test_ingestion_dates_are_iso_strings():
    item = parse_hf_models_response(
        [{"modelId": "demo/model", "lastModified": f"{date(2026, 7, 4).isoformat()}T00:00:00.000Z"}]
    )[0]

    assert item["published_at"] == "2026-07-04T00:00:00Z"

