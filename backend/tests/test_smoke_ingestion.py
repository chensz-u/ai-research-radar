from datetime import date
from pathlib import Path

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.models.source import Source
from app.services.report_service import generate_report
from app.services.seed_service import import_seed_directory
from scripts.smoke_ingestion import run_smoke


class RecordingProvider:
    provider_name = "test"
    model_name = "test-model"

    def __init__(self) -> None:
        self.calls = 0

    def generate_json(self, system_prompt: str, user_prompt: str) -> dict:
        self.calls += 1
        return {
            "one_line_summary": "Preview summary",
            "key_points": ["Point"],
            "tags": ["AI"],
            "impact_score": 50,
            "maturity_score": 40,
            "risk_notes": ["Verify source"],
            "target_audience": ["Researchers"],
        }


def test_run_smoke_fetches_upserts_and_invokes_llm_provider():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)
    TestingSessionLocal = sessionmaker(bind=engine)
    provider = RecordingProvider()

    with TestingSessionLocal() as session:
        session.add(Source(id="source_arxiv", name="arXiv", type="paper_api", url="https://arxiv.org"))
        session.commit()
        result = run_smoke(
            session,
            sources=["arxiv"],
            max_results=1,
            provider=provider,
            fetchers={
                "arxiv": lambda max_results: [
                    {
                        "source_id": "source_arxiv",
                        "item_type": "paper",
                        "title": "Smoke Paper",
                        "url": "https://arxiv.org/abs/2601.00001",
                        "external_id": "2601.00001",
                        "published_at": "2026-01-01T00:00:00Z",
                        "raw_summary": "A source-backed smoke test paper.",
                        "language": "en",
                        "tags": ["cs.AI"],
                    }
                ]
            },
        )

    assert result.total_fetched == 1
    assert result.total_created == 1
    assert result.insight_previews == 1
    assert provider.calls == 1


@pytest.mark.parametrize("seeded", [True, False])
def test_first_smoke_import_revises_preview_without_advancing_source_checks(seeded):
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    with sessionmaker(bind=engine)() as session:
        if seeded:
            import_seed_directory(session, Path(__file__).parents[2] / "data" / "seed")
        day = date(2026, 7, 4 if seeded else 5)
        report = generate_report(session, "daily", day, day)
        assert bool(report.item_ids) == seeded
        run_smoke(
            session, ["arxiv"], 1, RecordingProvider(),
            fetchers={"arxiv": lambda _: [{
                "source_id": "source_arxiv", "item_type": "paper",
                "title": "Later paper", "url": "https://example.org/paper",
                "published_at": "2026-07-05T00:00:00Z",
            }]},
        )
        assert report.version == 2
        if seeded:
            assert report.item_ids == []
        else:
            assert len(report.item_ids) == 1
            assert "arXiv · Later paper" in report.markdown_content
        assert report.data_scope == "collected"
        assert set(report.source_statuses.values()) == {"pending"}
    engine.dispose()
