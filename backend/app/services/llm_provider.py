from __future__ import annotations

import json
import os
from typing import Protocol

import httpx


class LLMProvider(Protocol):
    provider_name: str
    model_name: str

    def generate_json(self, system_prompt: str, user_prompt: str) -> dict:
        ...


class MockLLMProvider:
    provider_name = "mock"
    model_name = "mock-llm"

    def generate_json(self, system_prompt: str, user_prompt: str) -> dict:
        topic = infer_topic(user_prompt)
        return {
            "one_line_summary": f"Source-backed note about {topic}.",
            "key_points": [
                "Summarized from the supplied source text.",
                "Tags and scores are deterministic in mock mode.",
                "Use a real provider for production summaries.",
            ],
            "tags": [topic, "AI Research"],
            "impact_score": 70,
            "maturity_score": 60,
            "risk_notes": ["Mock provider output is for demo use only."],
            "target_audience": ["AI researchers", "Developers"],
        }


class OpenAICompatibleProvider:
    provider_name = "openai"

    def __init__(self, api_key: str | None = None, model_name: str = "gpt-4.1-mini") -> None:
        self.api_key = api_key or os.getenv("OPENAI_API_KEY")
        self.model_name = model_name

    def generate_json(self, system_prompt: str, user_prompt: str) -> dict:
        if not self.api_key:
            raise RuntimeError("OPENAI_API_KEY is required for OpenAICompatibleProvider")
        response = httpx.post(
            "https://api.openai.com/v1/chat/completions",
            headers={"Authorization": f"Bearer {self.api_key}"},
            json={
                "model": self.model_name,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                "response_format": {"type": "json_object"},
            },
            timeout=30.0,
        )
        response.raise_for_status()
        content = response.json()["choices"][0]["message"]["content"]
        return json.loads(content)


def infer_topic(text: str) -> str:
    lowered = text.casefold()
    if "vlm" in lowered or "vision" in lowered:
        return "VLM"
    if "agent" in lowered:
        return "Agent"
    if "rag" in lowered or "retrieval" in lowered:
        return "RAG"
    if "model" in lowered:
        return "Model"
    return "AI"


def get_llm_provider() -> LLMProvider:
    provider = os.getenv("LLM_PROVIDER", "mock").casefold()
    if provider == "openai":
        return OpenAICompatibleProvider()
    return MockLLMProvider()
