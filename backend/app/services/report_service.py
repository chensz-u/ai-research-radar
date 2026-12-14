from __future__ import annotations

from datetime import date, datetime, time, timezone
from typing import Literal

from sqlalchemy import and_, or_, select
from sqlalchemy.orm import Session, joinedload

from app.models.item import Item
from app.models.report import Report, ReportRevision, ReportTracking


ReportType = Literal["daily", "weekly", "topic"]
COVERAGE_NOTES = {
    "pending": "No items in this UTC period yet. Some sources are still pending.",
    "failed": "No items in this UTC period. At least one source failed.",
    "empty": "All sources were checked. No items were found in this UTC period.",
    "partial": "These results are partial. Some sources failed or are still pending.",
    "ready": "All sources were checked for this UTC period.",
}


def build_report_id(report_type: str, period_start: date, period_end: date) -> str:
    return (
        f"report_{report_type}_"
        f"{period_start.isoformat().replace('-', '_')}_"
        f"{period_end.isoformat().replace('-', '_')}"
    )


def select_report_items(
    session: Session, period_start: date, period_end: date
) -> list[Item]:
    # All source timestamps are normalized to UTC at ingestion, including on SQLite.
    start = datetime.combine(period_start, time.min, tzinfo=timezone.utc)
    end = datetime.combine(period_end, time.max, tzinfo=timezone.utc)
    statement = (
        select(Item)
        .options(joinedload(Item.source), joinedload(Item.insight))
        .where(Item.published_at.between(start, end))
        .order_by(Item.published_at.desc(), Item.id)
        .limit(10)
    )
    return list(session.scalars(statement).unique())


def coverage_status(sources: dict[str, str], has_items: bool) -> str:
    if sources and all(state == "success" for state in sources.values()):
        return "ready" if has_items else "empty"
    if has_items:
        return "partial"
    return "failed" if "failed" in sources.values() else "pending"


def _render(
    session: Session,
    report_type: str,
    start: date,
    end: date,
    sources: dict[str, str],
) -> Report:
    report_id = build_report_id(report_type, start, end)
    report = session.scalar(
        select(Report).where(Report.id == report_id).with_for_update(of=Report)
    )
    items = select_report_items(session, start, end)
    item_ids = [item.id for item in items]
    status = coverage_status(sources, bool(items))
    title = f"AI Research {report_type.title()} - {start}"
    if end != start:
        title += f" to {end}"
    markdown = build_markdown_report(title, items, status, sources)
    if report is None:
        report = Report(
            id=report_id, report_type=report_type, period_start=start, period_end=end
        )
        session.add(report)
        version = 1
    else:
        if (
            report.item_ids == item_ids
            and report.markdown_content == markdown
            and report.status == status
            and report.source_statuses == sources
        ):
            return report
        # Preserve the exact historical output, not a reconstruction from today's items.
        session.add(
            ReportRevision(
                id=report.id,
                version=report.version,
                title=report.title,
                report_type=report.report_type,
                period_start=start,
                period_end=end,
                markdown_content=report.markdown_content,
                item_ids=report.item_ids,
                created_at=report.created_at,
                status=report.status,
                source_statuses=report.source_statuses,
            )
        )
        version = report.version + 1

    report.title = title
    report.markdown_content = markdown
    report.item_ids = item_ids
    report.created_at = datetime.now(timezone.utc)
    if report.tracking is None:
        report.tracking = ReportTracking()
    report.tracking.version = version
    report.tracking.status = status
    report.tracking.source_statuses = sources
    session.flush()
    return report


def generate_report(
    session: Session,
    report_type: ReportType,
    period_start: date,
    period_end: date,
) -> Report:
    from app.services.ingestion_service import get_source_statuses

    if period_start > period_end:
        raise ValueError("period_start cannot be later than period_end")
    report = _render(
        session,
        report_type,
        period_start,
        period_end,
        get_source_statuses(session, period_end),
    )
    session.commit()
    session.refresh(report)
    return report


def refresh_affected_reports(session: Session, changed_dates: set[date]) -> None:
    """Refresh existing managed reports atomically with the caller's source transaction."""
    from app.services.ingestion_service import get_source_statuses, source_coverage

    # A successful retry can resolve missing coverage even without adding an item.
    candidates = ReportTracking.status.in_(("pending", "failed", "partial"))
    if changed_dates:
        candidates = or_(
            candidates,
            and_(
                Report.period_start <= max(changed_dates),
                Report.period_end >= min(changed_dates),
            ),
        )
    periods = session.execute(
        select(
            Report.id,
            Report.report_type,
            Report.period_start,
            Report.period_end,
            ReportTracking.source_statuses,
        )
        .outerjoin(ReportTracking)
        .where(candidates)
        .order_by(Report.id)
    ).all()
    if not periods:
        return
    coverage = source_coverage(session)
    for key, kind, start, end, previous in periods:
        if key != build_report_id(kind, start, end):
            # Imported examples and manually named historical exports stay intact.
            continue
        overlaps = any(start <= day <= end for day in changed_dates)
        if not overlaps and (
            previous is None or all(v == "success" for v in previous.values())
        ):
            continue
        sources = get_source_statuses(session, end, coverage)
        if overlaps or previous != sources:
            _render(session, kind, start, end, sources)


def report_versions(session: Session, report: Report) -> list[Report | ReportRevision]:
    history = (
        select(ReportRevision)
        .where(ReportRevision.id == report.id)
        .order_by(ReportRevision.version.desc())
    )
    return [report, *session.scalars(history)]


def build_markdown_report(
    title: str,
    items: list[Item],
    status: str,
    sources: dict[str, str],
) -> str:
    lines = [
        f"# {title}",
        "",
        "## Executive Summary",
        "",
        COVERAGE_NOTES[status],
        "",
        ", ".join(f"{name}: {state}" for name, state in sorted(sources.items())),
    ]
    for item_type, heading in (
        ("paper", "Top Papers"),
        ("project", "Top Projects"),
        ("model", "Model Releases"),
    ):
        group = [item for item in items if item.item_type == item_type]
        lines.extend(["", f"## {heading}", "", *format_items(group)])
    lines.extend(
        [
            "",
            "## Emerging Tags",
            "",
            ", ".join(top_tags(items)) or "No tags available.",
            "",
            "## Sources",
            "",
            *[f"- {item.source.name} · {item.title}: {item.url}" for item in items],
            "",
        ]
    )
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
    return [
        tag for tag, _ in sorted(tags.items(), key=lambda pair: (-pair[1], pair[0]))[:8]
    ]
