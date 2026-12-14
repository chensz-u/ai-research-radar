from datetime import date, datetime, timezone

import httpx
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.api.serializers import serialize_report
from app.db.base import Base
from app.models.item import Item
from app.models.report import Report
from app.models.source import Source
from app.services import ingestion_service, report_service
from app.services.report_service import generate_report
from tests.api_test_utils import clear_overrides, make_seeded_client


DAY = date(2026, 7, 4)
LATER = date(2026, 7, 5)
MIDNIGHT = datetime(2026, 7, 4, tzinfo=timezone.utc)


@pytest.fixture
def db():
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    with Session(engine, autoflush=False) as session:
        session.add(Source(id="source_arxiv", name="arXiv", type="paper_api"))
        session.commit()
        yield session
    engine.dispose()


def paper(key, published_at=MIDNIGHT):
    return Item(
        id=key,
        source_id="source_arxiv",
        item_type="paper",
        title=f"Study {key}",
        url=f"https://example.org/{key}",
        published_at=published_at,
    )


def test_report_does_not_borrow_items_or_count_missing_dates(db):
    db.add_all([paper("earlier"), paper("undated", None)])
    db.commit()
    report = generate_report(db, "daily", LATER, LATER)
    assert report.item_ids == []
    assert "example.org" not in report.markdown_content
    assert report.status == "pending" and report.version == 1


def test_utc_boundaries_and_deterministic_top_ten(db):
    db.add_all([paper(f"{i:02}") for i in reversed(range(11))])
    db.add(paper("late", datetime(2026, 7, 4, 23, 59, 59, 999999, tzinfo=timezone.utc)))
    db.add(paper("next-day", datetime(2026, 7, 5, tzinfo=timezone.utc)))
    db.commit()
    report = generate_report(db, "daily", DAY, DAY)
    assert report.item_ids == ["late"] + [f"{i:02}" for i in range(9)]
    assert report.status == "partial"
    assert "next-day" not in report.markdown_content
    assert all(
        f"https://example.org/{key}" in report.markdown_content
        for key in report.item_ids
    )


def test_revision_history_tracks_status_and_items_without_duplicate_writes(
    db, monkeypatch
):
    states = {"arxiv": "failed", "github": "success", "huggingface": "success"}
    monkeypatch.setattr(
        ingestion_service, "get_source_statuses", lambda *_: states.copy()
    )
    report = generate_report(db, "daily", DAY, DAY)
    assert report.status == "failed"
    assert generate_report(db, "daily", DAY, DAY).version == 1
    states["arxiv"] = "success"
    report_service.refresh_affected_reports(db, set())
    db.commit()
    assert report.version == 2 and report.status == "empty"
    db.add(paper("late"))
    db.flush()
    report_service.refresh_affected_reports(db, {DAY})
    db.commit()
    assert report.version == 3 and report.status == "ready"
    assert generate_report(db, "daily", DAY, DAY).version == 3
    versions = report_service.report_versions(db, report)
    assert [v.status for v in versions] == ["ready", "empty", "failed"]
    assert versions[-1].source_statuses["arxiv"] == "failed"
    assert versions[1].item_ids == []
    assert versions[0].item_ids == ["late"]


def test_refresh_and_ingest_rollback_together(db):
    report = generate_report(db, "weekly", DAY, LATER)
    db.add(paper("rollback"))
    db.flush()
    report_service.refresh_affected_reports(db, {DAY})
    assert report.item_ids == ["rollback"]
    db.rollback()
    assert report.item_ids == []
    assert report.version == 1 and len(report_service.report_versions(db, report)) == 1


def test_legacy_report_preserved_when_regenerated(tmp_path):
    from sqlalchemy.orm import sessionmaker

    from app.core.startup import initialize_database

    engine = create_engine(f"sqlite:///{tmp_path / 'legacy.db'}")
    report_id = "report_daily_2026_07_04_2026_07_04"
    with engine.begin() as connection:
        connection.exec_driver_sql("""CREATE TABLE reports (
            id VARCHAR(80) PRIMARY KEY, report_type VARCHAR(30), title VARCHAR(300),
            period_start DATE, period_end DATE, markdown_content TEXT,
            item_ids JSON, created_at DATETIME
        )""")
        connection.exec_driver_sql(
            """INSERT INTO reports VALUES (
            ?, 'daily', 'Legacy', '2026-07-04', '2026-07-04',
            'Previous content', '["legacy-item"]', '2026-07-04 00:00:00'
        )""",
            (report_id,),
        )
    initialize_database(engine, sessionmaker(engine), auto_seed=False)
    with Session(engine) as db:
        assert serialize_report(db.get(Report, report_id))["status"] == "legacy"
        current = generate_report(db, "daily", DAY, DAY)
        assert current.id == report_id and current.version == 2
        archived = report_service.report_versions(db, current)[1]
        assert (
            archived.status == "legacy"
            and archived.markdown_content == "Previous content"
        )
        assert archived.title == "Legacy" and archived.item_ids == ["legacy-item"]
    engine.dispose()


def test_versions_endpoint_and_reversed_dates():
    client = make_seeded_client()
    try:
        body = {
            "report_type": "daily",
            "period_start": "2026-07-04",
            "period_end": "2026-07-04",
        }
        report = client.post("/api/reports/generate", json=body).json()
        response = client.get(f"/api/reports/{report['id']}/versions")
        assert response.status_code == 200 and response.json() == [report]
        assert report["status"] == "partial" and report["version"] == 1
        assert report["source_statuses"]["arxiv"] == "pending"
        assert client.get("/api/reports/absent/versions").status_code == 404
        legacy = client.get("/api/reports/report_2026_07_04/versions").json()
        assert legacy[0]["version"] == 1 and legacy[0]["status"] == "legacy"
        body["period_start"] = "2026-07-05"
        assert client.post("/api/reports/generate", json=body).status_code == 422
    finally:
        clear_overrides()


def test_failed_source_retry_updates_existing_report_and_preserves_original(
    monkeypatch,
):
    def fetch(source, since):
        if source == "github" and not recovered:
            raise httpx.ReadTimeout("source unavailable")
        kind = {"arxiv": "paper", "github": "project", "huggingface": "model"}[source]
        return [
            {
                "source_id": f"source_{source}",
                "title": f"New {source} item",
                "item_type": kind,
                "url": f"https://example.org/{source}",
                "published_at": "2020-07-05T01:00:00+08:00",
            }
        ]

    recovered = False
    monkeypatch.setattr(ingestion_service, "fetch_source", fetch)
    client = make_seeded_client()
    try:
        run = client.post("/api/ingestion/run", json={}).json()["runs"][0]
        body = {
            "report_type": "daily",
            "period_start": "2020-07-04",
            "period_end": "2020-07-04",
        }
        original = client.post("/api/reports/generate", json=body).json()
        assert original["status"] == "partial" and len(original["item_ids"]) == 2
        assert original["source_statuses"]["github"] == "failed"
        recovered = True
        retry = client.post(f"/api/ingestion/runs/{run['id']}/retry")
        assert retry.json()["runs"][0]["status"] == "success"
        current = client.get(f"/api/reports/{original['id']}").json()
        assert current["status"] == "ready" and current["version"] == 2
        assert (
            len(current["item_ids"]) == 3
            and "example.org/github" in current["markdown_content"]
        )
        assert client.post("/api/reports/generate", json=body).json() == current
        history = client.get(f"/api/reports/{original['id']}/versions").json()
        assert history == [current, original]
    finally:
        clear_overrides()
