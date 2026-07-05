from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.ai_insight import AiInsight
from app.models.item import Item
from app.services.llm_provider import LLMProvider


SYSTEM_PROMPT = """You generate source-backed AI research radar insights.
Return JSON only. Do not invent claims that are not supported by the supplied title, summary, URL, and metadata."""


@dataclass(frozen=True)
class InsightResult:
    created: int = 0
    skipped_existing: int = 0


def generate_missing_insights(session: Session, provider: LLMProvider, limit: int = 50) -> InsightResult:
    items = list(
        session.scalars(select(Item).where(~Item.insight.has()).order_by(Item.published_at.desc()).limit(limit))
    )
    created = 0
    for item in items:
        payload = provider.generate_json(SYSTEM_PROMPT, build_user_prompt(item))
        item.insight = AiInsight(
            id=f"insight_{item.id}",
            one_line_summary=payload["one_line_summary"],
            key_points=list(payload["key_points"]),
            tags=list(payload["tags"]),
            impact_score=payload.get("impact_score"),
            maturity_score=payload.get("maturity_score"),
            risk_notes=list(payload["risk_notes"]),
            target_audience=list(payload["target_audience"]),
            llm_provider=provider.provider_name,
            llm_model=provider.model_name,
            generated_at=datetime.now(timezone.utc),
        )
        created += 1
    session.commit()
    return InsightResult(created=created, skipped_existing=0)


def build_user_prompt(item: Item) -> str:
    return "\n".join(
        [
            f"Title: {item.title}",
            f"Type: {item.item_type}",
            f"URL: {item.url}",
            f"Summary: {item.raw_summary}",
        ]
    )

