from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import AwareDatetime, BaseModel, Field, field_validator
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.services.ingestion_service import (
    SOURCES,
    IngestionConflict,
    ingestion_status,
    run_ingestion,
)

router = APIRouter(prefix="/api/ingestion", tags=["ingestion"])


class IngestRequest(BaseModel):
    sources: list[Literal["arxiv", "github", "huggingface"]] = Field(
        default_factory=lambda: list(SOURCES), min_length=1, max_length=3
    )
    since: AwareDatetime | None = None

    @field_validator("since")
    @classmethod
    def check_since(cls, value):
        if value and value > datetime.now(timezone.utc):
            raise ValueError("since cannot be in the future")
        return value


@router.get("/status")
def status(db: Session = Depends(get_db)) -> dict:
    return ingestion_status(db)


@router.post("/run")
def run(request: IngestRequest, db: Session = Depends(get_db)) -> dict:
    try:
        return run_ingestion(db, request.sources, since=request.since)
    except IngestionConflict as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc


@router.post("/runs/{run_id}/retry")
def retry(run_id: str, db: Session = Depends(get_db)) -> dict:
    try:
        return run_ingestion(db, retry_of=run_id)
    except IngestionConflict as exc:
        raise HTTPException(status_code=409, detail=str(exc)) from exc
