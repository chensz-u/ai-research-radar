from datetime import datetime, timezone

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.db.base import Base
from app.models.item import Item
from app.models.source import Source
from app.services.insight_service import generate_missing_insights
from app.services.llm_provider import MockLLMProvider


def test_mock_llm_provider_returns_required_insight_fields():
    provider = MockLLMProvider()

    result = provider.generate_json("system", "A paper about VLM benchmark failures")

    assert set(result) == {
        "one_line_summary",
        "key_points",
        "tags",
        "impact_score",
        "maturity_score",
        "risk_notes",
        "target_audience",
    }
    assert result["llm_provider"] if "llm_provider" in result else True


def test_generate_missing_insights_creates_source_backed_insight():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine)()
    session.add(Source(id="source_arxiv", name="arXiv", type="paper_api", url="https://arxiv.org"))
    session.add(
        Item(
            id="paper_demo",
            source_id="source_arxiv",
            item_type="paper",
            title="Demo VLM Paper",
            url="https://arxiv.org/abs/0000.00001",
            external_id="0000.00001",
            published_at=datetime.now(timezone.utc),
            raw_summary="A demo paper about multimodal benchmarks.",
            language="en",
        )
    )
    session.commit()

    result = generate_missing_insights(session, MockLLMProvider())

    assert result.created == 1
    item = session.get(Item, "paper_demo")
    assert item.insight is not None
    assert item.insight.one_line_summary
    assert item.insight.llm_provider == "mock"
    assert item.insight.llm_model == "mock-llm"

