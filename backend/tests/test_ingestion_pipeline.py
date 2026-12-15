from datetime import date, datetime, timedelta, timezone
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app.core.startup import initialize_database
from app.db.session import get_db
from app.main import app
from app.models.item import Item
from app.models.report import Report
from app.workers import scheduler


@pytest.fixture
def db_factory(tmp_path: Path):
    engine = create_engine(f"sqlite:///{tmp_path / 'ingestion.db'}")
    factory = sessionmaker(bind=engine, autoflush=False)
    initialize_database(engine, factory, auto_seed=False)
    yield factory
    engine.dispose()


@pytest.fixture
def api(db_factory):
    def _db():
        with db_factory() as session:
            yield session

    app.dependency_overrides[get_db] = _db
    yield TestClient(app)
    app.dependency_overrides.pop(get_db)


def row(source, stamp="2026-07-04T01:30:00Z", key="one"):
    return {
        "source_id": f"source_{source}",
        "url": f"https://example.org/{source}/{key}",
        "item_type": {"arxiv": "paper", "github": "project", "huggingface": "model"}[source],
        "title": f"{source} {key}",
        "published_at": stamp,
    }


def states(status):
    return {s["source"]: s for s in status["sources"]}


def test_unconfigured_db_has_no_implicit_progress(api):
    response = api.get("/api/ingestion/status")
    assert response.status_code == 200
    assert response.json()["runs"] == []
    assert {k: s["status"] for k, s in states(response.json()).items()} == {
        "arxiv": "idle", "github": "idle", "huggingface": "idle",
    }
    assert api.post("/api/ingestion/run", json={"sources": []}).status_code == 422
    assert api.post("/api/ingestion/run", json={"sources": ["unknown"]}).status_code == 422
    response = api.options("/api/ingestion/run", headers={
        "Origin": "http://127.0.0.1:3000",
        "Access-Control-Request-Method": "POST",
    })
    assert response.headers.get("access-control-allow-origin") == "http://127.0.0.1:3000"


def test_partial_run_and_retry_use_only_failed_source_with_old_watermark(api, db_factory, monkeypatch):
    from app.services import ingestion_service as ingestion

    calls = []

    def fetch(source, since):
        calls.append((source, since))
        if source == "github" and len(calls) == 3:
            raise httpx.ReadTimeout("timeout")
        return [row(source), row(source)]

    monkeypatch.setattr(ingestion, "fetch_source", fetch)
    first = api.post("/api/ingestion/run", json={"sources": ["github"]}).json()
    previous = states(first)["github"]
    assert previous["watermark"].startswith("2026-07-04T01:30:00")
    assert previous["last_success_at"]
    failed = api.post("/api/ingestion/run", json={}).json()
    head = failed["runs"][0]
    assert head["status"] == "partial"
    assert states(failed)["github"]["watermark"] == previous["watermark"]
    assert states(failed)["github"]["last_success_at"] == previous["last_success_at"]
    assert states(failed)["github"]["status"] == "failed"
    assert sum(r["created"] for r in head["results"]) == 2
    assert sum(r["skipped_duplicates"] for r in head["results"]) == 2
    assert states(api.get("/api/ingestion/status").json()) == states(failed)
    retry_url = f"/api/ingestion/runs/{head['id']}/retry"
    retried = api.post(retry_url)
    assert retried.status_code == 200
    retry = retried.json()["runs"][0]
    assert retry["retry_of"] == head["id"]
    assert retry["status"] == "success"
    assert [r["source"] for r in retry["results"]] == ["github"]
    assert api.post(retry_url).status_code == 409
    assert [k for k, _ in calls] == ["github", "arxiv", "github", "huggingface", "github"]
    assert calls[-1][1] == calls[2][1] == datetime(2026, 7, 4, 1, 30, tzinfo=timezone.utc)
    with db_factory() as db:
        assert len(db.scalars(select(Item)).all()) == 3


def test_backfill_updates_items_and_keeps_monotonic_progress(api, db_factory, monkeypatch):
    from app.services import ingestion_service as ingestion

    calls = []
    batches = iter([
        [row("github")],
        [row("github", "2026-07-05T01:30:00+08:00"), row("github", key="two")],
        [row("github", "2026-07-01T00:00:00Z", "historical")],
    ])

    def fetch(source, since):
        calls.append(since)
        return next(batches)

    monkeypatch.setattr(ingestion, "fetch_source", fetch)
    body = {"sources": ["github"]}
    api.post("/api/ingestion/run", json=body)
    incremental = api.post("/api/ingestion/run", json=body).json()
    stats = incremental["runs"][0]["results"][0]
    assert (stats["created"], stats["updated"]) == (1, 1)
    backfill = api.post("/api/ingestion/run", json={**body, "since": "2026-07-01T00:00:00Z"}).json()
    assert calls[-1] == datetime(2026, 7, 1, tzinfo=timezone.utc)
    assert states(backfill)["github"]["watermark"].startswith("2026-07-04T17:30:00")
    with db_factory() as db:
        assert len(db.scalars(select(Item)).all()) == 3


def test_daily_job_uses_previous_utc_date(monkeypatch, db_factory):
    monkeypatch.setattr(scheduler, "SessionLocal", db_factory)
    scheduler.generate_daily_report_job()
    with db_factory() as db:
        report = db.scalar(select(Report))
        assert report.period_end == report.period_start == datetime.now(timezone.utc).date() - timedelta(days=1)


def test_scheduled_job_uses_same_ingestion_pipeline(db_factory, monkeypatch):
    from app.services import ingestion_service as ingestion

    monkeypatch.setattr(scheduler, "SessionLocal", db_factory)
    monkeypatch.setattr(ingestion, "fetch_source", lambda source, since: [row(source)])
    scheduler.ingest_arxiv_job()
    with db_factory() as db:
        assert ingestion.ingestion_status(db)["runs"][0]["trigger"] == "scheduled"
        assert ingestion.get_source_statuses(db, date(2026, 7, 4))["arxiv"] == "success"


def test_restart_preserves_success_and_retries_only_interrupted_source(api, db_factory, monkeypatch):
    from app.services import ingestion_service as ingestion

    class Interrupted(BaseException):
        pass

    calls = []

    def fetch(source, since):
        calls.append((source, since))
        if len(calls) == 2:
            raise Interrupted
        return [row(source)]

    monkeypatch.setattr(ingestion, "fetch_source", fetch)
    with db_factory() as db, pytest.raises(Interrupted):
        ingestion.run_ingestion(
            db, ["arxiv", "github"], since=datetime(2026, 7, 1, tzinfo=timezone.utc),
        )
    with db_factory() as db:
        ingestion.recover_interrupted(db)
    status = api.get("/api/ingestion/status").json()
    assert status["runs"][0]["status"] == "partial"
    assert states(status)["arxiv"]["status"] == "success"
    assert states(status)["github"]["watermark"] is None
    retry = api.post(f"/api/ingestion/runs/{status['runs'][0]['id']}/retry")
    assert retry.json()["runs"][0]["status"] == "success"
    assert len(calls) == 3 and calls[1] == calls[2]


def test_refresh_failure_rolls_back_only_that_sources_items_and_progress(api, db_factory, monkeypatch):
    from app.services import ingestion_service as ingestion

    def fail_first_refresh(db, days):
        if db.scalar(select(Item).where(Item.source_id == "source_arxiv")):
            raise RuntimeError("report rendering failed")

    monkeypatch.setattr(ingestion, "fetch_source", lambda source, since: [row(source)])
    monkeypatch.setattr(ingestion, "refresh_affected_reports", fail_first_refresh)
    result = api.post("/api/ingestion/run", json={"sources": ["arxiv", "github"]}).json()
    assert result["runs"][0]["status"] == "partial"
    assert states(result)["arxiv"]["last_success_at"] is None
    assert states(result)["arxiv"]["watermark"] is None
    assert states(result)["github"]["status"] == "success"
    with db_factory() as db:
        assert db.scalars(select(Item.source_id)).all() == ["source_github"]


def test_manual_request_cannot_overlap_a_running_batch(api, monkeypatch):
    from app.services import ingestion_service as ingestion

    observed = []

    def fetch(source, since):
        observed.append(api.post("/api/ingestion/run", json={}).status_code)
        observed.append(states(api.get("/api/ingestion/status").json())[source]["status"])
        return [row(source)]

    monkeypatch.setattr(ingestion, "fetch_source", fetch)
    response = api.post("/api/ingestion/run", json={"sources": ["arxiv"]})
    assert response.json()["runs"][0]["status"] == "success"
    assert observed == [409, "running"]


def test_scheduler_disabled_at_startup_makes_no_remote_call(tmp_path, monkeypatch):
    from app import main
    from app.db import session as session_module

    engine = create_engine(f"sqlite:///{tmp_path / 'offline.db'}")
    monkeypatch.setattr(main, "engine", engine)
    monkeypatch.setattr(main, "SessionLocal", sessionmaker(bind=engine))
    monkeypatch.setattr(session_module, "SessionLocal", main.SessionLocal)
    monkeypatch.setenv("AUTO_SEED", "false")
    monkeypatch.setenv("ENABLE_SCHEDULER", "false")
    monkeypatch.setattr(main, "create_scheduler", lambda **kwargs: pytest.fail("scheduler started"))
    monkeypatch.setattr(httpx.HTTPTransport, "handle_request", lambda *args: pytest.fail("network"))
    with TestClient(app) as client:
        assert client.get("/api/ingestion/status").json()["runs"] == []
    engine.dispose()


def test_verified_source_replaces_seed_for_same_url_even_when_seed_is_newer(api, db_factory, monkeypatch):
    from app.services import ingestion_service as ingestion
    from app.services.seed_service import import_seed_directory

    seed_dir = Path(__file__).parents[2] / "data" / "seed"
    with db_factory() as db:
        import_seed_directory(db, seed_dir)
    real = {
        **row("github", "2026-07-01T10:20:00Z"),
        "url": "https://github.com/openai/codex",
        "external_id": "openai/codex",
        "stars": 154,
    }
    monkeypatch.setattr(ingestion, "fetch_source", lambda *args: [real])
    response = api.post("/api/ingestion/run", json={"sources": ["github"]}).json()
    assert response["runs"][0]["results"][0]["updated"] == 1
    with db_factory() as db:
        import_seed_directory(db, seed_dir)
    item = api.get("/api/items/project_001").json()
    assert item["data_origin"] == "collected"
    assert item["title"] == real["title"]
    assert item["insight"]["impact_score"] is None
    summary = api.get("/api/dashboard/summary").json()
    assert summary["data_origins"] == {"seed": 49, "collected": 1, "unknown": 0}
    assert summary["hot_projects"][0]["stars"] == 154
    assert summary["hot_projects"][0]["star_delta_7d"] is None


@pytest.fixture
def preview_report(api, db_factory):
    from app.services.seed_service import import_seed_directory

    with db_factory() as db:
        import_seed_directory(db, Path(__file__).parents[2] / "data" / "seed")
        db.add(Item(
            id="legacy", title="Unverified entry", source_id="source_github",
            item_type="project", url="https://example.org/legacy",
            published_at=datetime(2026, 7, 4, 23, tzinfo=timezone.utc),
        ))
        db.commit()
    return api.post("/api/reports/generate", json={
        "report_type": "daily", "period_start": "2026-07-04", "period_end": "2026-07-04",
    }).json()


def test_empty_collection_does_not_publish_sample_items_as_ready(api, preview_report, monkeypatch):
    from app.services import ingestion_service

    monkeypatch.setattr(ingestion_service, "fetch_source", lambda *_: [])
    run = api.post("/api/ingestion/run", json={}).json()["runs"][0]
    assert run["status"] == "success"
    current = api.get(f"/api/reports/{preview_report['id']}").json()
    assert current["status"] == "empty"
    assert current["item_ids"] == [] and "https://" not in current["markdown_content"]
    assert current["data_scope"] == "collected"
    assert "Collected items only" in current["markdown_content"]


def test_retry_filters_before_top_ten_and_preserves_preview_origins(api, preview_report, monkeypatch):
    from app.services import ingestion_service

    def fetch(source, since):
        if not recovered:
            raise httpx.ReadTimeout("offline")
        return [
            {**row(source), "url": "https://huggingface.co/Qwen/Qwen2.5-VL-7B-Instruct"},
            row(source, "2026-07-04T00:00:00Z", "new"),
        ]

    recovered = False
    monkeypatch.setattr(ingestion_service, "fetch_source", fetch)
    run = api.post("/api/ingestion/run", json={"sources": ["huggingface"]}).json()["runs"][0]
    path = f"/api/reports/{preview_report['id']}"
    failed = api.get(path).json()
    assert failed["status"] == "failed" and failed["item_ids"] == []
    recovered = True
    retry = api.post(f"/api/ingestion/runs/{run['id']}/retry").json()["runs"][0]
    assert retry["status"] == "success"
    current = api.get(path).json()
    assert current["data_scope"] == "collected"
    assert len(current["item_ids"]) == 2 and current["item_ids"][0] == "model_001"
    assert "example.org/huggingface/new" in current["markdown_content"]
    assert "Unverified entry" not in current["markdown_content"]
    assert preview_report["data_scope"] == "preview"
    assert "model_001" in preview_report["item_ids"]
    assert "Local preview" in preview_report["markdown_content"]
    assert "[seed]" in preview_report["markdown_content"]
    assert "[unknown]" in preview_report["markdown_content"]
    assert api.get(path + "/versions").json() == [current, failed, preview_report]


def test_legacy_seed_recognition_requires_more_than_an_id_prefix(api, db_factory):
    from app.models.source import Source

    with db_factory() as db:
        db.add(Source(id="source_github", name="GitHub", type="project_api"))
        db.add(Item(id="project_888", title="Other", source_id="source_github",
                    item_type="project", url="https://example.com/legacy"))
        db.commit()
    assert api.get("/api/items/project_888").json()["data_origin"] == "unknown"
    with db_factory() as db:
        initialize_database(db.get_bind(), db_factory, auto_seed=True)
    summary = api.get("/api/dashboard/summary").json()
    assert summary["data_origins"] == {"seed": 50, "collected": 0, "unknown": 1}
