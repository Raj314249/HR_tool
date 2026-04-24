"""
routers/positions.py — CRUD for Job Positions.
GET    /positions
POST   /positions
GET    /positions/{id}
PUT    /positions/{id}
DELETE /positions/{id}
"""
from __future__ import annotations

import uuid
import logging
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select, update, delete

from database import get_session
from models.db_models import Position

router = APIRouter(prefix="/api", tags=["Positions"])
logger = logging.getLogger(__name__)


# ── Schemas ───────────────────────────────────────────────────────────────────

class PositionCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    department: str | None = None
    jd_text: str = Field(..., min_length=20)
    status: Literal["open", "closed"] = "open"


class PositionUpdate(BaseModel):
    title: str | None = None
    department: str | None = None
    jd_text: str | None = None
    status: Literal["open", "closed"] | None = None


class PositionOut(BaseModel):
    id: str
    title: str
    department: str | None
    jd_text: str
    status: str
    created_at: str

    model_config = {"from_attributes": True}


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("/positions", response_model=list[PositionOut], summary="List all positions")
async def list_positions(status: str | None = None):
    async with get_session() as session:
        q = select(Position).order_by(Position.created_at.desc())
        if status:
            q = q.where(Position.is_active == (status == "open"))
        result = await session.execute(q)
        positions = result.scalars().all()
    return [
        PositionOut(
            id=p.id,
            title=p.title,
            department=p.department,
            jd_text=p.jd_text,
            status="open" if p.is_active else "closed",
            created_at=str(p.created_at),
        )
        for p in positions
    ]


@router.post("/positions", response_model=PositionOut, status_code=201, summary="Create a position")
async def create_position(body: PositionCreate):
    async with get_session() as session:
        pos = Position(
            id=str(uuid.uuid4()),
            title=body.title,
            department=body.department,
            jd_text=body.jd_text,
            is_active=(body.status == "open"),
        )
        session.add(pos)
    return PositionOut(
        id=pos.id,
        title=pos.title,
        department=pos.department,
        jd_text=pos.jd_text,
        status="open" if pos.is_active else "closed",
        created_at=str(pos.created_at),
    )


@router.get("/positions/{position_id}", response_model=PositionOut, summary="Get a position")
async def get_position(position_id: str):
    async with get_session() as session:
        result = await session.execute(
            select(Position).where(Position.id == position_id)
        )
        pos = result.scalar_one_or_none()
    if not pos:
        raise HTTPException(status_code=404, detail="Position not found.")
    return PositionOut(
        id=pos.id,
        title=pos.title,
        department=pos.department,
        jd_text=pos.jd_text,
        status="open" if pos.is_active else "closed",
        created_at=str(pos.created_at),
    )


@router.put("/positions/{position_id}", response_model=PositionOut, summary="Update a position")
async def update_position(position_id: str, body: PositionUpdate):
    updates = {k: v for k, v in body.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=422, detail="No fields to update.")

    async with get_session() as session:
        result = await session.execute(
            select(Position).where(Position.id == position_id)
        )
        pos = result.scalar_one_or_none()
        if not pos:
            raise HTTPException(status_code=404, detail="Position not found.")
        for key, val in updates.items():
            if key == "status":
                pos.is_active = (val == "open")
            else:
                setattr(pos, key, val)
        session.add(pos)

    return PositionOut(
        id=pos.id,
        title=pos.title,
        department=pos.department,
        jd_text=pos.jd_text,
        status="open" if pos.is_active else "closed",
        created_at=str(pos.created_at),
    )


@router.delete("/positions/{position_id}", status_code=204, summary="Delete a position")
async def delete_position(position_id: str):
    async with get_session() as session:
        result = await session.execute(
            select(Position).where(Position.id == position_id)
        )
        pos = result.scalar_one_or_none()
        if not pos:
            raise HTTPException(status_code=404, detail="Position not found.")
        await session.delete(pos)
