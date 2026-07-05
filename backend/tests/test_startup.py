from pathlib import Path

from sqlalchemy import create_engine, select
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.core.startup import initialize_database
from app.db.base import Base
from app.models.item import Item
from app.models.source import Source


def test_initialize_database_creates_tables_and_seeds_once():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(bind=engine)
    seed_dir = Path(__file__).parents[2] / "data" / "seed"

    first = initialize_database(engine, TestingSessionLocal, seed_dir, auto_seed=True)
    second = initialize_database(engine, TestingSessionLocal, seed_dir, auto_seed=True)

    with TestingSessionLocal() as session:
        source_count = len(session.scalars(select(Source)).all())
        item_count = len(session.scalars(select(Item)).all())

    assert first.items_created > 0
    assert second.items_created == 0
    assert source_count > 0
    assert item_count > 0
    Base.metadata.drop_all(engine)
