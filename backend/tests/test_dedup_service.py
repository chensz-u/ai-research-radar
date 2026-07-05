from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.db.base import Base
from app.models.item import Item
from app.models.source import Source
from app.services.dedup_service import upsert_normalized_items


def make_session():
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    return sessionmaker(bind=engine)()


def test_upsert_normalized_items_creates_items_and_skips_duplicate_urls():
    session = make_session()
    session.add(Source(id="source_arxiv", name="arXiv", type="paper_api", url="https://arxiv.org"))
    session.commit()
    rows = [
        {
            "source_id": "source_arxiv",
            "item_type": "paper",
            "title": "A Paper",
            "url": "https://arxiv.org/abs/0000.00001",
            "external_id": "0000.00001",
            "published_at": "2026-07-04T00:00:00Z",
            "raw_summary": "Summary",
            "language": "en",
            "tags": ["VLM"],
        },
        {
            "source_id": "source_arxiv",
            "item_type": "paper",
            "title": "A Paper Duplicate",
            "url": "https://arxiv.org/abs/0000.00001",
            "external_id": "0000.00001",
            "published_at": "2026-07-04T00:00:00Z",
            "raw_summary": "Summary",
            "language": "en",
            "tags": ["VLM"],
        },
    ]

    result = upsert_normalized_items(session, rows)

    assert result.created == 1
    assert result.skipped_duplicates == 1
    assert result.skipped_invalid == 0
    item = session.query(Item).one()
    assert item.id.startswith("paper_")
    assert item.insight.one_line_summary == "A Paper"
    assert item.insight.tags == ["VLM"]


def test_upsert_normalized_items_skips_invalid_rows_without_url_or_title():
    session = make_session()
    session.add(Source(id="source_github", name="GitHub", type="project_api", url="https://github.com"))
    session.commit()

    result = upsert_normalized_items(
        session,
        [
            {"source_id": "source_github", "item_type": "project", "title": "", "url": "https://github.com/x/y"},
            {"source_id": "source_github", "item_type": "project", "title": "Missing URL", "url": ""},
        ],
    )

    assert result.created == 0
    assert result.skipped_invalid == 2
    assert session.query(Item).count() == 0

