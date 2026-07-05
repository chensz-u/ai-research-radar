from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.api.serializers import serialize_item
from app.db.session import get_db
from app.models.item import Item


router = APIRouter(prefix="/api/items", tags=["items"])

SortField = Literal["published_at", "impact_score", "maturity_score", "title"]
SortOrder = Literal["asc", "desc"]
ItemType = Literal["paper", "project", "model", "article"]


@router.get("")
def list_items(
    item_type: ItemType | None = Query(default=None, alias="type"),
    tag: str | None = None,
    q: str | None = None,
    sort: SortField = "published_at",
    order: SortOrder = "desc",
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
) -> dict:
    statement = select(Item).options(joinedload(Item.source), joinedload(Item.insight))
    if item_type:
        statement = statement.where(Item.item_type == item_type)
    items = list(db.scalars(statement).unique())

    if tag:
        items = [item for item in items if item.insight and tag in item.insight.tags]
    if q:
        query = q.casefold()
        items = [
            item
            for item in items
            if query in item.title.casefold() or query in item.raw_summary.casefold()
        ]

    reverse = order == "desc"
    items.sort(key=lambda item: sort_key(item, sort), reverse=reverse)

    total = len(items)
    start = (page - 1) * page_size
    end = start + page_size
    return {
        "items": [serialize_item(item) for item in items[start:end]],
        "total": total,
        "page": page,
        "page_size": page_size,
    }


@router.get("/{item_id}")
def get_item(item_id: str, db: Session = Depends(get_db)) -> dict:
    item = db.get(Item, item_id)
    if item is None:
        raise HTTPException(
            status_code=404,
            detail={"code": "ITEM_NOT_FOUND", "message": "Item not found"},
        )
    return serialize_item(item)


def sort_key(item: Item, sort: SortField) -> object:
    if sort == "impact_score":
        return item.insight.impact_score if item.insight and item.insight.impact_score is not None else -1
    if sort == "maturity_score":
        return item.insight.maturity_score if item.insight and item.insight.maturity_score is not None else -1
    if sort == "title":
        return item.title.casefold()
    return item.published_at or ""

