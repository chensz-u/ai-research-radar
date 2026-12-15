"""Shared ingestion jobs for the HTTP API and the single-process scheduler."""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from threading import Lock
from uuid import uuid4

import httpx
from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.core.dates import as_utc
from app.models.ingestion import IngestionRun, SourceAttempt
from app.models.source import Source
from app.services.arxiv_service import fetch_arxiv_papers
from app.services.dedup_service import upsert_normalized_items
from app.services.github_service import fetch_github_projects
from app.services.hf_service import fetch_hf_models
from app.services.report_service import refresh_affected_reports

SOURCES = {
    "arxiv": ("arXiv", "paper_api", "https://arxiv.org"),
    "github": ("GitHub", "project_api", "https://github.com"),
    "huggingface": ("Hugging Face", "model_api", "https://huggingface.co"),
}
_ingestion_lock = Lock()


class IngestionConflict(Exception):
    pass


def fetch_source(source: str, since: datetime | None) -> list[dict]:
    fetch = {
        "arxiv": fetch_arxiv_papers,
        "github": fetch_github_projects,
        "huggingface": fetch_hf_models,
    }[source]
    return fetch(since=since)


def _latest(db: Session, source: str, *, successful: bool = False) -> SourceAttempt | None:
    statement = select(SourceAttempt).where(SourceAttempt.source == source)
    if successful:
        statement = statement.where(SourceAttempt.status == "success")
    return db.scalar(statement.order_by(SourceAttempt.started_at.desc()).limit(1))


def source_coverage(session: Session) -> dict[str, tuple[date | None, str]]:
    coverage = {}
    for source in SOURCES:
        last_ok = _latest(session, source, successful=True)
        latest = _latest(session, source)
        coverage[source] = (
            as_utc(last_ok.started_at).date() if last_ok else None,
            latest.status if latest else "idle",
        )
    return coverage


def get_source_statuses(
    session: Session, period_end: date,
    coverage: dict[str, tuple[date | None, str]] | None = None,
) -> dict[str, str]:
    """A newer failure does not invalidate an earlier successful check after the period."""
    return {
        source: "success" if checked and checked > period_end else
        "failed" if current == "failed" else "pending"
        for source, (checked, current) in (coverage or source_coverage(session)).items()
    }


def _run_summary(run: IngestionRun) -> dict:
    outcomes = {attempt.status for attempt in run.results}
    status = "running" if "running" in outcomes else (
        next(iter(outcomes)) if len(outcomes) == 1 else "partial"
    )
    return {
        "id": run.id,
        "trigger": run.trigger,
        "started_at": as_utc(run.started_at),
        "finished_at": None if status == "running" else max(as_utc(a.finished_at) for a in run.results),
        "retry_of": run.retry_of,
        "status": status,
        "results": [
            {
                "source": a.source,
                "status": a.status,
                "since": as_utc(a.since),
                "created": a.created,
                "updated": a.updated,
                "skipped_duplicates": a.skipped_duplicates,
                "skipped_invalid": a.skipped_invalid,
                "error": a.error,
            }
            for a in run.results
        ],
    }


def ingestion_status(db: Session) -> dict:
    sources = []
    for source in SOURCES:
        latest = _latest(db, source)
        last_ok = _latest(db, source, successful=True)
        sources.append({
            "source": source,
            "status": latest.status if latest else "idle",
            "last_run_id": latest.run_id if latest else None,
            "error": latest.error if latest else None,
            "watermark": as_utc(last_ok.watermark) if last_ok else None,
            "last_success_at": as_utc(last_ok.finished_at) if last_ok else None,
        })
    recent = select(IngestionRun).options(selectinload(IngestionRun.results)).order_by(
        IngestionRun.started_at.desc()
    ).limit(20)
    return {"sources": sources, "runs": [_run_summary(r) for r in db.scalars(recent)]}


def ensure_source(db: Session, source: str) -> Source:
    provider = db.get(Source, "source_" + source)
    if provider is None:
        name, kind, url = SOURCES[source]
        provider = Source(id="source_" + source, name=name, type=kind, url=url)
        db.add(provider)
        db.flush()
    return provider


def _collect(
    db: Session,
    run_id: str,
    source: str,
    since: datetime | None,
) -> None:
    # Do not hold a database transaction while the provider is responding.
    rows = fetch_source(source, since)
    if any(row["source_id"] != "source_" + source for row in rows):
        raise ValueError("unexpected source in response")
    attempt = db.get(SourceAttempt, (run_id, source))
    provider = ensure_source(db, source)

    result = upsert_normalized_items(db, rows, commit=False)
    attempt.created = result.created
    attempt.updated = result.updated
    attempt.skipped_duplicates = result.skipped_duplicates
    attempt.skipped_invalid = result.skipped_invalid
    previous = as_utc(attempt.watermark)
    if result.newest and (previous is None or result.newest > previous):
        attempt.watermark = result.newest

    now = datetime.now(timezone.utc)
    attempt.status = "success"
    attempt.finished_at = provider.last_fetched_at = now
    db.flush()
    refresh_affected_reports(db, result.changed_dates | {now.date(), now.date() - timedelta(days=1)})
    db.commit()


def _failure_reason(exc: Exception) -> str:
    # A response body or database error may contain user data, so store only the category.
    if isinstance(exc, httpx.HTTPStatusError):
        return f"HTTP {exc.response.status_code}"
    if isinstance(exc, httpx.TimeoutException):
        return "Source request timed out"
    if isinstance(exc, ValueError):
        return "Incomplete or invalid source response"
    return f"Ingestion failed ({type(exc).__name__})"


def _fail(db: Session, attempt: SourceAttempt, message: str) -> None:
    attempt.status = "failed"
    attempt.error = message
    attempt.finished_at = datetime.now(timezone.utc)
    db.flush()


def recover_interrupted(db: Session) -> None:
    """Invoked once at application startup, before starting the in-process scheduler."""
    pending = db.scalars(select(SourceAttempt).where(SourceAttempt.status == "running")).all()
    for attempt in pending:
        _fail(db, attempt, "Interrupted before commit. Retry this source.")
    if pending:
        refresh_affected_reports(db, {as_utc(a.started_at).date() for a in pending})
        db.commit()


def run_ingestion(
    db: Session,
    sources: list[str] | None = None,
    *,
    trigger: str = "manual",
    since: datetime | None = None,
    retry_of: str | None = None,
) -> dict:
    if not _ingestion_lock.acquire(blocking=trigger == "scheduled"):
        raise IngestionConflict("An ingestion run is in progress")
    try:
        targets = {}
        for source in dict.fromkeys(sources if sources is not None else SOURCES):
            previous = _latest(db, source)
            if retry_of:
                if not previous or previous.run_id != retry_of or previous.status != "failed":
                    continue
                cutoff = as_utc(previous.since)
            else:
                watermark = as_utc(previous.watermark) if previous else None
                # Backfills may move the lower bound earlier, never skip pending entries.
                cutoff = min(filter(None, [as_utc(since), watermark]), default=None)
            targets[source] = (cutoff, previous.watermark if previous else None)
        if not targets:
            raise IngestionConflict("No outstanding failed sources in this run")

        run_id = uuid4().hex
        now = datetime.now(timezone.utc)
        db.add(IngestionRun(
            id=run_id,
            trigger="retry" if retry_of else trigger,
            retry_of=retry_of,
            started_at=now,
            results=[
                SourceAttempt(source=name, since=cutoff, watermark=watermark, started_at=now)
                for name, (cutoff, watermark) in targets.items()
            ],
        ))
        db.commit()

        for source, (cutoff, _) in targets.items():
            try:
                _collect(db, run_id, source, cutoff)
            except Exception as exc:
                db.rollback()
                attempt = db.get(SourceAttempt, (run_id, source))
                _fail(db, attempt, _failure_reason(exc))
                # Failed jobs must remain retryable even if report rendering caused the rollback.
                try:
                    with db.begin_nested():
                        today = datetime.now(timezone.utc).date()
                        refresh_affected_reports(db, {today, today - timedelta(days=1)})
                except Exception as refresh_error:
                    attempt.error += f"; report refresh failed ({type(refresh_error).__name__})"
                db.commit()
        return ingestion_status(db)
    finally:
        _ingestion_lock.release()
