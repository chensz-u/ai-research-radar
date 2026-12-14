from __future__ import annotations

from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, model_validator
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.serializers import serialize_report
from app.db.session import get_db
from app.models.report import Report
from app.services.report_service import generate_report as generate_report_record
from app.services.report_service import report_versions


router = APIRouter(prefix="/api/reports", tags=["reports"])


class GenerateReportRequest(BaseModel):
    report_type: Literal["daily", "weekly", "topic"]
    period_start: date
    period_end: date

    @model_validator(mode="after")
    def ordered_period(self) -> GenerateReportRequest:
        if self.period_start > self.period_end:
            raise ValueError("period_start cannot be later than period_end")
        return self


@router.get("")
def list_reports(db: Session = Depends(get_db)) -> list[dict]:
    reports = db.scalars(select(Report).order_by(Report.created_at.desc())).all()
    return [serialize_report(report) for report in reports]


@router.get("/latest")
def latest_report(db: Session = Depends(get_db)) -> dict:
    report = db.scalars(select(Report).order_by(Report.created_at.desc())).first()
    if report is None:
        raise report_not_found("No reports found")
    return serialize_report(report)


@router.get("/{report_id}")
def get_report(report_id: str, db: Session = Depends(get_db)) -> dict:
    report = db.get(Report, report_id)
    if report is None:
        raise report_not_found("Report not found")
    return serialize_report(report)


@router.get("/{report_id}/versions")
def version_history(report_id: str, db: Session = Depends(get_db)) -> list[dict]:
    report = db.get(Report, report_id)
    if report is None:
        raise report_not_found("Report not found")
    return [serialize_report(version) for version in report_versions(db, report)]


@router.post("/generate", status_code=status.HTTP_201_CREATED)
def generate_report(
    request: GenerateReportRequest, db: Session = Depends(get_db)
) -> dict:
    report = generate_report_record(
        db,
        report_type=request.report_type,
        period_start=request.period_start,
        period_end=request.period_end,
    )
    return serialize_report(report)


def report_not_found(message: str) -> HTTPException:
    return HTTPException(
        status_code=404,
        detail={"code": "REPORT_NOT_FOUND", "message": message},
    )
