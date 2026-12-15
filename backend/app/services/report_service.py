from __future__ import annotations

from datetime import date, datetime, time, timezone
from typing import Literal

from sqlalchemy import and_, or_, select
from sqlalchemy.orm import Session, joinedload

from app.models.ingestion import IngestionRun
from app.models.item import Item, ItemProvenance
from app.models.report import Report, ReportRevision, ReportScope, ReportTracking


ReportType = Literal["daily", "weekly", "topic"]
DataScope = Literal["preview", "collected"]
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


def current_data_scope(session: Session) -> DataScope:
    # Failed and empty runs still count. The standalone preview CLI writes items without a run.
    has_run = select(IngestionRun.id).exists()
    has_collected = select(ItemProvenance.item_id).where(ItemProvenance.origin == "collected").exists()
    return "collected" if session.scalar(select(or_(has_run, has_collected))) else "preview"


def select_report_items(
    session: Session, period_start: date, period_end: date, scope: DataScope
) -> list[Item]:
    # All source timestamps are normalized to UTC at ingestion, including on SQLite.
    start = datetime.combine(period_start, time.min, tzinfo=timezone.utc)
    end = datetime.combine(period_end, time.max, tzinfo=timezone.utc)
    statement = (
        select(Item)
        .options(joinedload(Item.source), joinedload(Item.insight))
        .where(Item.published_at.between(start, end))
    )
    if scope == "collected":
        statement = statement.where(Item.provenance.has(ItemProvenance.origin == "collected"))
    statement = statement.order_by(Item.published_at.desc(), Item.id).limit(10)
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
    scope: DataScope,
) -> Report:
    report_id = build_report_id(report_type, start, end)
    report = session.scalar(
        select(Report).where(Report.id == report_id).with_for_update(of=Report)
    )
    items = select_report_items(session, start, end, scope)
    item_ids = [item.id for item in items]
    status = coverage_status(sources, bool(items))
    title = f"AI Research {report_type.title()} - {start}"
    if end != start:
        title += f" to {end}"
    markdown = build_markdown_report(title, items, status, sources, scope)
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
            and report.data_scope == scope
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
    session.add(ReportScope(report_id=report.id, version=version, scope=scope))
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
        current_data_scope(session),
    )
    session.commit()
    session.refresh(report)
    return report


def refresh_affected_reports(session: Session, changed_dates: set[date]) -> None:
    """Refresh existing managed reports atomically with the caller's source transaction."""
    from app.services.ingestion_service import get_source_statuses, source_coverage

    # A first run replaces previews even when it finds no rows or covers another day.
    scope = current_data_scope(session)
    candidates = or_(
        ReportTracking.status.in_(("pending", "failed", "partial")),
        and_(
            ReportTracking.report_id.is_not(None),
            ReportTracking.data_scope.is_distinct_from(scope),
        ),
    )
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
            ReportTracking.data_scope,
        )
        .outerjoin(ReportTracking)
        .where(candidates)
        .order_by(Report.id)
    ).all()
    if not periods:
        return
    coverage = source_coverage(session)
    for key, kind, start, end, previous, previous_scope in periods:
        if key != build_report_id(kind, start, end):
            # Imported examples and manually named historical exports stay intact.
            continue
        overlaps = any(start <= day <= end for day in changed_dates)
        if not overlaps and previous is None:
            continue
        sources = get_source_statuses(session, end, coverage)
        if overlaps or previous != sources or previous_scope != scope:
            _render(session, kind, start, end, sources, scope)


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
    scope: DataScope,
) -> str:
    lines = [
        f"# {title}",
        "",
        "## Executive Summary",
        "",
        "Collected items only." if scope == "collected" else
        "Local preview. Sources may include sample items and entries of unknown origin.",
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
            *[f"- [{item.data_origin}] {item.source.name} · {item.title}: {item.url}" for item in items],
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
