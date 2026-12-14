from __future__ import annotations

import json
from dataclasses import dataclass
from datetime import date, datetime, timezone
from pathlib import Path
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.dates import as_utc, parse_datetime
from app.db.base import Base
from app.db.session import engine
from app.models.ai_insight import AiInsight
from app.models.item import Item, ItemProvenance
from app.models.report import Report
from app.models.source import Source


@dataclass(frozen=True)
class SeedImportResult:
    sources_created: int = 0
    items_created: int = 0
    insights_created: int = 0
    reports_created: int = 0


def parse_date(value: str) -> date:
    return date.fromisoformat(value)


def load_json(path: Path) -> list[dict[str, Any]]:
    with path.open("r", encoding="utf-8") as handle:
        data = json.load(handle)
    if not isinstance(data, list):
        raise ValueError(f"{path} must contain a JSON list")
    return data


def import_seed_directory(session: Session, seed_dir: Path) -> SeedImportResult:
    sources_created = import_sources(session, seed_dir / "sources.json")
    items_created, insights_created = import_items(session, seed_dir)
    reports_created = import_reports(session, seed_dir / "reports.json")
    session.commit()
    return SeedImportResult(
        sources_created=sources_created,
        items_created=items_created,
        insights_created=insights_created,
        reports_created=reports_created,
    )


def import_sources(session: Session, path: Path) -> int:
    created = 0
    for row in load_json(path):
        if session.get(Source, row["id"]):
            continue
        session.add(
            Source(
                id=row["id"],
                name=row["name"],
                type=row["type"],
                url=row.get("url"),
                enabled=row.get("enabled", True),
                last_fetched_at=parse_datetime(row.get("last_fetched_at")),
            )
        )
        created += 1
    session.flush()
    return created


def _recognize_seed(item: Item, row: dict) -> None:
    if (item.provenance is None and
            all(getattr(item, key) == row[key] for key in ("id", "url", "title", "source_id", "item_type"))
            and as_utc(item.published_at) == parse_datetime(row.get("published_at"))):
        item.provenance = ItemProvenance(origin="seed")


def recognize_legacy_seeds(session: Session, seed_dir: Path) -> None:
    """Existing V1 rows can be identified even when automatic import is disabled."""
    for filename in ("papers.json", "projects.json", "models.json"):
        if not (seed_dir / filename).is_file():
            continue
        seeds = {row["id"]: row for row in load_json(seed_dir / filename)}
        for item in session.scalars(select(Item).where(Item.id.in_(seeds))):
            _recognize_seed(item, seeds[item.id])
    session.commit()


def import_items(session: Session, seed_dir: Path) -> tuple[int, int]:
    created_items = 0
    created_insights = 0
    for filename in ("papers.json", "projects.json", "models.json"):
        for row in load_json(seed_dir / filename):
            existing = session.scalar(select(Item).where(Item.url == row["url"]))
            if existing:
                _recognize_seed(existing, row)
                continue
            item = Item(
                id=row["id"],
                provenance=ItemProvenance(origin="seed"),
                source_id=row["source_id"],
                item_type=row["item_type"],
                title=row["title"],
                url=row["url"],
                external_id=row.get("external_id"),
                published_at=parse_datetime(row.get("published_at")),
                raw_summary=row.get("raw_summary", ""),
                language=row.get("language", "en"),
            )
            insight_row = row["insight"]
            item.insight = AiInsight(
                id=f"insight_{row['id']}",
                one_line_summary=insight_row["one_line_summary"],
                key_points=insight_row["key_points"],
                tags=insight_row["tags"],
                impact_score=insight_row.get("impact_score"),
                maturity_score=insight_row.get("maturity_score"),
                risk_notes=insight_row["risk_notes"],
                target_audience=insight_row["target_audience"],
                llm_provider=insight_row.get("llm_provider", "mock"),
                llm_model=insight_row.get("llm_model", "mock-llm"),
                generated_at=parse_datetime(insight_row["generated_at"]) or datetime.now(timezone.utc),
            )
            session.add(item)
            created_items += 1
            created_insights += 1
    session.flush()
    return created_items, created_insights


def import_reports(session: Session, path: Path) -> int:
    created = 0
    for row in load_json(path):
        if session.get(Report, row["id"]):
            continue
        session.add(
            Report(
                id=row["id"],
                report_type=row["report_type"],
                title=row["title"],
                period_start=parse_date(row["period_start"]),
                period_end=parse_date(row["period_end"]),
                markdown_content=row["markdown_content"],
                item_ids=row["item_ids"],
                created_at=parse_datetime(row["created_at"]) or datetime.now(timezone.utc),
            )
        )
        created += 1
    session.flush()
    return created


def main() -> None:
    Base.metadata.create_all(engine)
    from app.db.session import SessionLocal

    seed_dir = Path(__file__).parents[3] / "data" / "seed"
    with SessionLocal() as session:
        result = import_seed_directory(session, seed_dir)
    print(result)


if __name__ == "__main__":
    main()
