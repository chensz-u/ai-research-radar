from datetime import date
from pathlib import Path

from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.models.report import Report
from app.services.report_service import generate_report
from app.services.seed_service import import_seed_directory


def test_generate_report_is_idempotent_and_source_backed():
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
        first = generate_report(
            session,
            report_type="daily",
            period_start=date(2026, 7, 4),
            period_end=date(2026, 7, 4),
        )
        second = generate_report(
            session,
            report_type="daily",
            period_start=date(2026, 7, 4),
            period_end=date(2026, 7, 4),
        )

        reports = session.scalars(
            select(Report).where(Report.id == "report_daily_2026_07_04_2026_07_04")
        ).all()

    assert first.id == second.id
    assert len(reports) == 1
    assert "## Sources" in first.markdown_content
    assert first.item_ids
