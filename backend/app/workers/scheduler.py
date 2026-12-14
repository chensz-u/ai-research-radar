from __future__ import annotations

from datetime import date, datetime, timedelta, timezone

try:
    from apscheduler.schedulers.background import BackgroundScheduler
except ModuleNotFoundError:
    BackgroundScheduler = None

from app.db.session import SessionLocal
from app.services.ingestion_service import run_ingestion
from app.services.report_service import generate_report


def create_scheduler(start: bool = True):
    scheduler = BackgroundScheduler(timezone="UTC") if BackgroundScheduler else FallbackScheduler()
    scheduler.add_job(ingest_arxiv_job, "interval", hours=6, id="ingest_arxiv", replace_existing=True)
    scheduler.add_job(ingest_github_job, "interval", hours=6, id="ingest_github", replace_existing=True)
    scheduler.add_job(ingest_huggingface_job, "interval", hours=12, id="ingest_huggingface", replace_existing=True)
    scheduler.add_job(generate_daily_report_job, "cron", hour=0, minute=10, id="generate_daily_report", replace_existing=True)
    if start:
        scheduler.start()
    return scheduler


def ingest_arxiv_job() -> None:
    with SessionLocal() as session:
        run_ingestion(session, ["arxiv"], trigger="scheduled")


def ingest_github_job() -> None:
    with SessionLocal() as session:
        run_ingestion(session, ["github"], trigger="scheduled")


def ingest_huggingface_job() -> None:
    with SessionLocal() as session:
        run_ingestion(session, ["huggingface"], trigger="scheduled")


def generate_daily_report_job(target_date: date | None = None) -> None:
    report_date = target_date or datetime.now(timezone.utc).date() - timedelta(days=1)
    with SessionLocal() as session:
        generate_report(
            session,
            report_type="daily",
            period_start=report_date,
            period_end=report_date,
        )


class FallbackJob:
    def __init__(self, job_id: str, func) -> None:
        self.id = job_id
        self.func = func


class FallbackScheduler:
    def __init__(self) -> None:
        self._jobs: list[FallbackJob] = []
        self.started = False

    def add_job(self, func, trigger: str, *args, id: str, replace_existing: bool = True, **kwargs) -> None:
        if replace_existing:
            self._jobs = [job for job in self._jobs if job.id != id]
        self._jobs.append(FallbackJob(id, func))

    def get_jobs(self) -> list[FallbackJob]:
        return list(self._jobs)

    def start(self) -> None:
        self.started = True
