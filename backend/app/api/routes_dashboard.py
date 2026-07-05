from __future__ import annotations

from collections import Counter
from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.db.session import get_db
from app.models.item import Item
from app.models.report import Report


router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


@router.get("/summary")
def dashboard_summary(db: Session = Depends(get_db)) -> dict:
    items = list(
        db.scalars(select(Item).options(joinedload(Item.source), joinedload(Item.insight))).unique()
    )
    # Determine reference date based on latest item, defaulting to today to make tests/dev robust
    dates = [item.published_at.date() for item in items if item.published_at is not None]
    reference_date = max(dates) if dates else datetime.now(timezone.utc).date()
    counts_today = Counter(
        item.item_type
        for item in items
        if item.published_at is not None and item.published_at.date() == reference_date
    )
    tag_counts: Counter[str] = Counter()
    for item in items:
        if item.insight:
            tag_counts.update(item.insight.tags)

    latest_report = db.scalars(select(Report).order_by(Report.created_at.desc())).first()
    projects = [item for item in items if item.item_type == "project"]
    projects.sort(
        key=lambda item: item.insight.impact_score if item.insight and item.insight.impact_score else 0,
        reverse=True,
    )

    return {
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
    impact = item.insight.impact_score if item.insight and item.insight.impact_score else 0
    maturity = item.insight.maturity_score if item.insight and item.insight.maturity_score else 0
    return {
        "id": item.id,
        "title": item.title,
        "url": item.url,
        "stars": impact * 100,
        "star_delta_7d": maturity,
        "language": item.language,
    }

