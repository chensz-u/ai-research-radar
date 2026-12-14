from __future__ import annotations

from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


class Item(Base):
    __tablename__ = "items"

    id: Mapped[str] = mapped_column(String(80), primary_key=True)
    source_id: Mapped[str] = mapped_column(ForeignKey("sources.id"), nullable=False)
    item_type: Mapped[str] = mapped_column(String(30), nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(500), nullable=False)
    url: Mapped[str] = mapped_column(String(1000), nullable=False, unique=True, index=True)
    external_id: Mapped[str | None] = mapped_column(String(200), nullable=True)
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    raw_summary: Mapped[str] = mapped_column(Text, nullable=False, default="")
    language: Mapped[str] = mapped_column(String(20), nullable=False, default="en")

    source: Mapped["Source"] = relationship(back_populates="items")
    provenance: Mapped[ItemProvenance | None] = relationship(
        lazy="joined", cascade="all, delete-orphan"
    )
    insight: Mapped["AiInsight | None"] = relationship(
        back_populates="item",
        cascade="all, delete-orphan",
        uselist=False,
    )

    @property
    def data_origin(self) -> str:
        return self.provenance.origin if self.provenance else "unknown"


class ItemProvenance(Base):
    """Add provenance without altering legacy item rows or their stable IDs."""

    __tablename__ = "item_provenance"

    item_id: Mapped[str] = mapped_column(ForeignKey("items.id"), primary_key=True)
    origin: Mapped[str] = mapped_column(String(12))
    github_stars: Mapped[int | None]

