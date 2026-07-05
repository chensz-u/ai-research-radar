from __future__ import annotations

from datetime import date, datetime, timezone
from typing import Literal

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.item import Item
from app.models.report import Report


ReportType = Literal["daily", "weekly", "topic"]


def generate_report(
    session: Session,
    report_type: ReportType,
    period_start: date,
    period_end: date,
) -> Report:
    report_id = build_report_id(report_type, period_start, period_end)
    existing = session.get(Report, report_id)
    if existing:
        return existing

    items = list(
        session.scalars(
            select(Item)
            .options(joinedload(Item.source), joinedload(Item.insight))
            .order_by(Item.published_at.desc())
        ).unique()
    )
    selected_items = select_report_items(items, period_start, period_end)
    report = Report(
        id=report_id,
        report_type=report_type,
        title=f"AI Research {report_type.title()} - {period_start}",
        period_start=period_start,
        period_end=period_end,
        markdown_content=build_markdown_report(report_type, period_start, selected_items),
        item_ids=[item.id for item in selected_items],
        created_at=datetime.now(timezone.utc),
    )
    session.add(report)
    session.commit()
    session.refresh(report)
    return report


def build_report_id(report_type: str, period_start: date, period_end: date) -> str:
    return (
        f"report_{report_type}_"
        f"{period_start.isoformat().replace('-', '_')}_"
        f"{period_end.isoformat().replace('-', '_')}"
    )


def select_report_items(items: list[Item], period_start: date, period_end: date) -> list[Item]:
    in_period = [
        item
        for item in items
        if item.published_at and period_start <= item.published_at.date() <= period_end
    ]
    return (in_period or items)[:10]


def build_markdown_report(report_type: str, period_start: date, items: list[Item]) -> str:
    papers = [item for item in items if item.item_type == "paper"][:5]
    projects = [item for item in items if item.item_type == "project"][:5]
    models = [item for item in items if item.item_type == "model"][:5]
    lines = [
        f"# AI Research {report_type.title()} - {period_start}",
        "",
        "## Executive Summary",
        "",
        "This source-backed report was generated from tracked AI research items.",
        "",
        "## Top Papers",
        "",
        *format_items(papers),
        "",
        "## Top Projects",
        "",
        *format_items(projects),
        "",
        "## Model Releases",
        "",
        *format_items(models),
        "",
        "## Emerging Tags",
        "",
        ", ".join(top_tags(items)) or "No tags available.",
        "",
        "## Sources",
        "",
        *[f"- {item.title}: {item.url}" for item in items],
        "",
    ]
    return "\n".join(lines)


def format_items(items: list[Item]) -> list[str]:
    if not items:
        return ["- No items available."]
    return [
        f"- {item.title}: {item.insight.one_line_summary if item.insight else item.raw_summary} ({item.url})"
        for item in items
    ]


def top_tags(items: list[Item]) -> list[str]:
    tags: dict[str, int] = {}
    for item in items:
        if item.insight:
            for tag in item.insight.tags:
                tags[tag] = tags.get(tag, 0) + 1
    return [tag for tag, _ in sorted(tags.items(), key=lambda pair: (-pair[1], pair[0]))[:8]]
