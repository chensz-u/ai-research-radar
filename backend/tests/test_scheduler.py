from datetime import date
from pathlib import Path

from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.models.report import Report
from app.services.seed_service import import_seed_directory
from app.workers import scheduler as scheduler_module
from app.workers.scheduler import create_scheduler


def test_create_scheduler_registers_ingestion_and_report_jobs():
    scheduler = create_scheduler(start=False)

    job_ids = {job.id for job in scheduler.get_jobs()}

    assert {"ingest_arxiv", "ingest_github", "ingest_huggingface", "generate_daily_report"} <= job_ids


def test_scheduler_jobs_point_to_real_job_functions():
    scheduler = create_scheduler(start=False)

    jobs = {job.id: job for job in scheduler.get_jobs()}

    assert jobs["ingest_arxiv"].func.__name__ == "ingest_arxiv_job"
    assert jobs["ingest_github"].func.__name__ == "ingest_github_job"
    assert jobs["ingest_huggingface"].func.__name__ == "ingest_huggingface_job"


def test_daily_report_job_creates_idempotent_report(monkeypatch):
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    TestingSessionLocal = sessionmaker(bind=engine)
    seed_dir = Path(__file__).parents[2] / "data" / "seed"
    with TestingSessionLocal() as session:
        import_seed_directory(session, seed_dir)

    monkeypatch.setattr(scheduler_module, "SessionLocal", TestingSessionLocal)

    scheduler_module.generate_daily_report_job(target_date=date(2026, 7, 4))
    scheduler_module.generate_daily_report_job(target_date=date(2026, 7, 4))

    with TestingSessionLocal() as session:
        reports = session.scalars(
            select(Report).where(Report.id == "report_daily_2026_07_04_2026_07_04")
        ).all()

    assert len(reports) == 1
    assert reports[0].item_ids
