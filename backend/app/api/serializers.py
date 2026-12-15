from __future__ import annotations

from datetime import date, datetime

from app.core.dates import as_utc
from app.models.ai_insight import AiInsight
from app.models.item import Item
from app.models.report import Report, ReportRevision
from app.models.source import Source


def iso_datetime(value: datetime | None) -> str | None:
    if value is None:
        return None
    return value.isoformat().replace("+00:00", "Z")


def iso_date(value: date) -> str:
    return value.isoformat()


def serialize_source(source: Source) -> dict:
    return {
        "id": source.id,
        "name": source.name,
        "type": source.type,
        "url": source.url,
    }


def serialize_insight(insight: AiInsight | None) -> dict | None:
    if insight is None:
        return None
    return {
        "one_line_summary": insight.one_line_summary,
        "key_points": insight.key_points,
        "tags": insight.tags,
        "impact_score": insight.impact_score,
        "maturity_score": insight.maturity_score,
        "risk_notes": insight.risk_notes,
        "target_audience": insight.target_audience,
        "llm_provider": insight.llm_provider,
        "llm_model": insight.llm_model,
        "generated_at": iso_datetime(insight.generated_at),
    }


def serialize_item(item: Item) -> dict:
    return {
        "id": item.id,
        "data_origin": item.data_origin,
        "item_type": item.item_type,
        "title": item.title,
        "url": item.url,
        "external_id": item.external_id,
        "published_at": iso_datetime(as_utc(item.published_at)),
        "raw_summary": item.raw_summary,
        "language": item.language,
        "source": serialize_source(item.source),
        "insight": serialize_insight(item.insight),
    }


def serialize_report(report: Report | ReportRevision) -> dict:
    return {
        "id": report.id,
        "version": report.version,
        "status": report.status,
        "source_statuses": report.source_statuses,
        "data_scope": report.data_scope,
        "report_type": report.report_type,
        "title": report.title,
        "period_start": iso_date(report.period_start),
        "period_end": iso_date(report.period_end),
        "markdown_content": report.markdown_content,
        "item_ids": report.item_ids,
        "created_at": iso_datetime(as_utc(report.created_at)),
    }
