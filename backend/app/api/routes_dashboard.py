from __future__ import annotations

from collections import Counter
from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.dates import as_utc
from app.db.session import get_db
from app.models.item import Item
from app.models.report import Report


router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/summary")
def dashboard_summary(db: Session = Depends(get_db)) -> dict:
    items = list(
        db.scalars(select(Item).options(joinedload(Item.source), joinedload(Item.insight))).unique()
    )
    dates = [as_utc(item.published_at).date() for item in items if item.published_at is not None]
    reference_date = max(dates) if dates else datetime.now(timezone.utc).date()
    origins = Counter(item.data_origin for item in items)
    counts_today = Counter(
        item.item_type
        for item in items
        if item.published_at is not None and as_utc(item.published_at).date() == reference_date
    )
    tag_counts: Counter[str] = Counter()
    for item in items:
        if item.insight:
            tag_counts.update(item.insight.tags)

    latest_report = db.scalars(select(Report).order_by(Report.created_at.desc())).first()
    projects = [item for item in items if item.item_type == "project"]
    projects.sort(
        key=lambda item: (
            item.provenance.github_stars if item.provenance and item.provenance.github_stars is not None else -1,
            item.insight.impact_score if item.insight and item.insight.impact_score else 0,
        ),
        reverse=True,
    )

    return {
        "reference_date": reference_date.isoformat(),
        "data_origins": {name: origins[name] for name in ("seed", "collected", "unknown")},
        "paper_count_today": counts_today["paper"],
        "project_count_today": counts_today["project"],
        "model_count_today": counts_today["model"],
        "total_items": len(items),
        "top_tags": [
            {"tag": tag, "count": count}
            for tag, count in sorted(tag_counts.items(), key=lambda pair: (-pair[1], pair[0]))[:10]
        ],
        "hot_projects": [serialize_hot_project(project) for project in projects[:5]],
        "latest_report_id": latest_report.id if latest_report else None,
    }


def serialize_hot_project(item: Item) -> dict:
    return {
        "id": item.id,
        "title": item.title,
        "url": item.url,
        "stars": item.provenance.github_stars if item.provenance else None,
        "star_delta_7d": None,
        "language": item.language,
    }

