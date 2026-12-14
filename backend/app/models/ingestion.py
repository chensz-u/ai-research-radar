from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Index, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class IngestionRun(Base):
    __tablename__ = "ingestion_runs"

    id: Mapped[str] = mapped_column(String(32), primary_key=True)
    trigger: Mapped[str] = mapped_column(String(20))
    retry_of: Mapped[str | None] = mapped_column(ForeignKey("ingestion_runs.id"))
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    results: Mapped[list[SourceAttempt]] = relationship(order_by="SourceAttempt.source")


class SourceAttempt(Base):
    """One committed checkpoint per source, even if a sibling source fails."""

    __tablename__ = "source_attempts"
    __table_args__ = (Index("ix_attempt_source_time", "source", "started_at"),)

    run_id: Mapped[str] = mapped_column(ForeignKey("ingestion_runs.id"), primary_key=True)
    source: Mapped[str] = mapped_column(String(30), primary_key=True)
    started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    finished_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    since: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    watermark: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    status: Mapped[str] = mapped_column(String(20), default="running")
    error: Mapped[str | None] = mapped_column(String(200))
    created: Mapped[int] = mapped_column(default=0)
    updated: Mapped[int] = mapped_column(default=0)
    skipped_duplicates: Mapped[int] = mapped_column(default=0)
    skipped_invalid: Mapped[int] = mapped_column(default=0)
