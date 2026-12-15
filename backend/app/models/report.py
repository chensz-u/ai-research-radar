from __future__ import annotations

from datetime import date, datetime

from sqlalchemy import Date, DateTime, ForeignKey, JSON, String, Text, select
from sqlalchemy.orm import Mapped, column_property, mapped_column, relationship

from app.db.base import Base


class ReportContent:
    report_type: Mapped[str] = mapped_column(String(30), nullable=False)
    title: Mapped[str] = mapped_column(String(300), nullable=False)
    period_start: Mapped[date] = mapped_column(Date, nullable=False)
    period_end: Mapped[date] = mapped_column(Date, nullable=False)
    markdown_content: Mapped[str] = mapped_column(Text, nullable=False)
    item_ids: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False
    )


class Report(ReportContent, Base):
    """Keep the original table and IDs readable, including databases from V1."""

    __tablename__ = "reports"

    id: Mapped[str] = mapped_column(String(80), primary_key=True)
    tracking: Mapped[ReportTracking | None] = relationship(
        lazy="joined", cascade="all, delete-orphan"
    )

    @property
    def version(self) -> int:
        return self.tracking.version if self.tracking else 1

    @property
    def status(self) -> str:
        return self.tracking.status if self.tracking else "legacy"

    @property
    def source_statuses(self) -> dict[str, str]:
        return self.tracking.source_statuses if self.tracking else {}

    @property
    def data_scope(self) -> str | None:
        return self.tracking.data_scope if self.tracking else None


class ReportScope(Base):
    """An item's origin can change after publication, so record the filter per edition."""

    __tablename__ = "report_scopes"

    report_id: Mapped[str] = mapped_column(ForeignKey("reports.id"), primary_key=True)
    version: Mapped[int] = mapped_column(primary_key=True)
    scope: Mapped[str] = mapped_column(String(12))


def scope_at_version(report_id, version):
    return column_property(
        select(ReportScope.scope)
        .where(ReportScope.report_id == report_id, ReportScope.version == version)
        .scalar_subquery()
    )


class ReportTracking(Base):
    """One current coverage record per generated report, absent for legacy data."""

    __tablename__ = "report_tracking"

    report_id: Mapped[str] = mapped_column(ForeignKey("reports.id"), primary_key=True)
    version: Mapped[int] = mapped_column()
    data_scope: Mapped[str | None] = scope_at_version(report_id, version)
    status: Mapped[str] = mapped_column(String(20))
    source_statuses: Mapped[dict[str, str]] = mapped_column(JSON)


class ReportRevision(ReportContent, Base):
    """Archive the previous rendering before replacing the active report."""

    __tablename__ = "report_revisions"

    id: Mapped[str] = mapped_column(
        "report_id", ForeignKey("reports.id"), primary_key=True
    )
    version: Mapped[int] = mapped_column(primary_key=True)
    data_scope: Mapped[str | None] = scope_at_version(id, version)
    status: Mapped[str] = mapped_column(String(20))
    source_statuses: Mapped[dict[str, str]] = mapped_column(JSON)
