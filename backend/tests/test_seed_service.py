from pathlib import Path

from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker

from app.db.base import Base
from app.models.ai_insight import AiInsight
from app.models.item import Item
from app.models.report import Report
from app.models.source import Source
from app.services.seed_service import import_seed_directory


def make_session():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    return sessionmaker(bind=engine)()


def test_import_seed_directory_imports_sources_items_insights_and_reports():
    session = make_session()
    seed_dir = Path(__file__).parents[2] / "data" / "seed"

    result = import_seed_directory(session, seed_dir)

    assert result.sources_created == 3
    assert result.items_created == 50
    assert result.insights_created == 50
    assert result.reports_created == 1
    assert session.scalar(select(Source).where(Source.id == "source_arxiv")).name == "arXiv"
    assert session.query(Item).filter_by(item_type="paper").count() >= 20
    assert session.query(Item).filter_by(item_type="project").count() >= 20
    assert session.query(Item).filter_by(item_type="model").count() >= 10
    assert session.query(AiInsight).count() == session.query(Item).count()
    assert session.query(Report).count() == 1


def test_import_seed_directory_is_idempotent_by_source_item_and_report_ids():
    session = make_session()
    seed_dir = Path(__file__).parents[2] / "data" / "seed"

    first = import_seed_directory(session, seed_dir)
    second = import_seed_directory(session, seed_dir)

    assert first.items_created == 50
    assert second.sources_created == 0
    assert second.items_created == 0
    assert second.insights_created == 0
    assert second.reports_created == 0
    assert session.query(Item).count() == 50
    assert session.query(AiInsight).count() == 50
    assert session.query(Report).count() == 1


def test_seed_items_have_frontend_contract_fields():
    session = make_session()
    seed_dir = Path(__file__).parents[2] / "data" / "seed"

    import_seed_directory(session, seed_dir)
    item = session.scalars(select(Item).where(Item.item_type == "paper")).first()

    assert item is not None
    assert item.id
    assert item.item_type in {"paper", "project", "model", "article"}
    assert item.title
    assert item.url.startswith("https://")
    assert item.language
    assert item.source.id
    assert item.source.name
    assert item.source.type
    assert item.insight is not None
    assert item.insight.one_line_summary
    assert isinstance(item.insight.key_points, list)
    assert isinstance(item.insight.tags, list)
    assert isinstance(item.insight.risk_notes, list)
    assert isinstance(item.insight.target_audience, list)
    assert item.insight.llm_provider == "mock"
    assert item.insight.llm_model == "mock-llm"
