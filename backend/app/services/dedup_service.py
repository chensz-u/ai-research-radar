from __future__ import annotations

import hashlib
from dataclasses import dataclass
from datetime import date, datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.dates import as_utc, parse_datetime
from app.models.ai_insight import AiInsight
from app.models.item import Item, ItemProvenance


@dataclass(frozen=True)
class UpsertResult:
    created: int = 0
    skipped_duplicates: int = 0
    skipped_invalid: int = 0
    updated: int = 0
    newest: datetime | None = None
    changed_dates: frozenset[date] = frozenset()


def upsert_normalized_items(
    session: Session, rows: list[dict], *, commit: bool = True
) -> UpsertResult:
    created = updated = skipped_duplicates = 0
    valid = [row for row in rows if is_valid_row(row)]
    urls = list(dict.fromkeys(row["url"] for row in valid))
    by_url = {}
    for start in range(0, len(urls), 500):
        query = select(Item).options(joinedload(Item.insight)).where(
            Item.url.in_(urls[start:start + 500])
        )
        by_url.update({item.url: item for item in session.scalars(query)})

    changed_dates = set()
    newest = None
    for row in valid:
        existing = by_url.get(row["url"])
        stamp = parse_datetime(row.get("published_at"))
        if stamp and (not newest or stamp > newest):
            newest = stamp
        if existing:
            previous = as_utc(existing.published_at)
            if existing.source_id != row["source_id"] or (
                existing.data_origin != "seed" and (stamp is None or (previous and stamp <= previous))
            ):
                skipped_duplicates += 1
                continue
            item = existing
            if previous:
                changed_dates.add(previous.date())
            updated += 1
        else:
            item = Item(
                id=build_item_id(row),
                source_id=row["source_id"],
                item_type=row["item_type"],
                url=row["url"],
                external_id=row.get("external_id"),
            )
            session.add(item)
            by_url[item.url] = item
            created += 1

        if stamp:
            changed_dates.add(stamp.date())
        if item.provenance is None:
            item.provenance = ItemProvenance(origin="collected")
        item.provenance.origin = "collected"
        item.provenance.github_stars = row.get("stars")
        item.external_id = row.get("external_id")
        item.published_at = stamp
        item.title = row["title"]
        item.raw_summary = row.get("raw_summary") or ""
        item.language = row.get("language") or "en"
        if item.insight is None:
            item.insight = AiInsight(
                id=f"insight_{item.id}",
                impact_score=row.get("impact_score"),
                maturity_score=row.get("maturity_score"),
                risk_notes=["Auto-generated seed insight; verify source before citing."],
                target_audience=["AI researchers", "Developers"],
                llm_provider="mock",
                llm_model="mock-llm",
            )
        if item.insight.llm_provider == "mock":
            item.insight.impact_score = row.get("impact_score")
            item.insight.maturity_score = row.get("maturity_score")
            item.insight.risk_notes = ["Mock summary. Verify the original source before citing."]
            item.insight.one_line_summary = item.title
            item.insight.key_points = [item.raw_summary or "No summary provided."]
            item.insight.tags = list(row.get("tags") or [])
            item.insight.generated_at = datetime.now(timezone.utc)

    session.flush()
    if commit:
        session.commit()
    return UpsertResult(
        created=created, updated=updated, skipped_duplicates=skipped_duplicates,
        skipped_invalid=len(rows) - len(valid), newest=newest, changed_dates=frozenset(changed_dates),
    )


def is_valid_row(row: dict) -> bool:
    return bool(row.get("source_id") and row.get("item_type") and row.get("title") and row.get("url"))


def build_item_id(row: dict) -> str:
    digest = hashlib.sha1(row["url"].encode("utf-8")).hexdigest()[:12]
    return f"{row['item_type']}_{digest}"
