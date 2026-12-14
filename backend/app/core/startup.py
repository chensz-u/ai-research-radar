from __future__ import annotations

import os
from pathlib import Path

from sqlalchemy import Engine
from sqlalchemy.orm import sessionmaker

from app.db.base import Base
from app.services.seed_service import SeedImportResult, import_seed_directory, recognize_legacy_seeds


def default_seed_dir() -> Path:
    configured = os.getenv("SEED_DIR")
    if configured:
        return Path(configured)
    return Path(__file__).parents[3] / "data" / "seed"


def should_auto_seed() -> bool:
    return os.getenv("AUTO_SEED", "true").lower() in {"1", "true", "yes", "on"}


def initialize_database(
    engine: Engine,
    session_factory: sessionmaker,
    seed_dir: Path | None = None,
    auto_seed: bool | None = None,
) -> SeedImportResult:
    from app import models  # noqa: F401

    Base.metadata.create_all(engine)
    if auto_seed is None:
        auto_seed = should_auto_seed()
    resolved_seed_dir = seed_dir or default_seed_dir()
    if not auto_seed:
        with session_factory() as session:
            recognize_legacy_seeds(session, resolved_seed_dir)
        return SeedImportResult()

    if not resolved_seed_dir.exists():
        return SeedImportResult()

    with session_factory() as session:
        return import_seed_directory(session, resolved_seed_dir)
