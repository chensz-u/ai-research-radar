from __future__ import annotations

import hashlib
from dataclasses import dataclass
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.ai_insight import AiInsight
from app.models.item import Item


@dataclass(frozen=True)
class UpsertResult:
    created: int = 0
    skipped_duplicates: int = 0
    skipped_invalid: int = 0


def upsert_normalized_items(session: Session, rows: list[dict]) -> UpsertResult:
    created = 0
    skipped_duplicates = 0
    skipped_invalid = 0
    for row in rows:
        if not is_valid_row(row):
            skipped_invalid += 1
            continue
        existing = session.scalar(select(Item).where(Item.url == row["url"]))
        if existing:
            skipped_duplicates += 1
            continue
        item = Item(
            id=build_item_id(row),
            source_id=row["source_id"],
            item_type=row["item_type"],
            title=row["title"],
            url=row["url"],
            external_id=row.get("external_id"),
            published_at=parse_datetime(row.get("published_at")),
            raw_summary=row.get("raw_summary") or "",
            language=row.get("language") or "en",
        )
        item.insight = AiInsight(
            id=f"insight_{item.id}",
            one_line_summary=row["title"],
            key_points=[row.get("raw_summary") or "No summary provided."],
            tags=list(row.get("tags") or []),
            impact_score=row.get("impact_score"),
            maturity_score=row.get("maturity_score"),
            risk_notes=["Auto-generated seed insight; verify source before citing."],
            target_audience=["AI researchers", "Developers"],
            llm_provider="mock",
            llm_model="mock-llm",
            generated_at=datetime.now(timezone.utc),
        )
        session.add(item)
        created += 1
    session.commit()
    return UpsertResult(created, skipped_duplicates, skipped_invalid)


def is_valid_row(row: dict) -> bool:
    return bool(row.get("source_id") and row.get("item_type") and row.get("title") and row.get("url"))


def build_item_id(row: dict) -> str:
    digest = hashlib.sha1(row["url"].encode("utf-8")).hexdigest()[:12]
    return f"{row['item_type']}_{digest}"


def parse_datetime(value: str | None) -> datetime | None:
    if not value:
        return None
    return datetime.fromisoformat(value.replace("Z", "+00:00"))

