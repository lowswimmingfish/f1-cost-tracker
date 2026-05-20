from __future__ import annotations
from datetime import date
from typing import Literal, Optional
from pydantic import BaseModel, field_validator

ExpenseCategory = Literal[
    "race_operations",
    "crash_damage",
    "power_unit",
    "aero_development",
    "logistics",
    "personnel",
]

SourceType = Literal["official", "reported", "estimated"]


# ── Team ──────────────────────────────────────────────────────────────────────

class TeamBase(BaseModel):
    id:            str
    name:          str
    short_name:    str
    color:         str
    season:        int
    base_cost_cap: float
    note:          Optional[str] = None


class TeamSummary(TeamBase):
    """팀 목록 조회 시 지출 요약 포함"""
    total_spent: float
    remaining:   float
    used_pct:    float  # 0~100

    model_config = {"from_attributes": True}


class TeamDetail(TeamSummary):
    """팀 상세 조회 시 레이스별 지출 내역 포함"""
    expenses: list[ExpenseOut]

    model_config = {"from_attributes": True}


# ── Race ──────────────────────────────────────────────────────────────────────

class RaceBase(BaseModel):
    id:           str
    season:       int
    round:        int
    name:         str
    circuit:      str
    country:      str
    date:         date
    has_sprint:   bool
    is_cancelled: bool


class RaceSummary(RaceBase):
    model_config = {"from_attributes": True}


class RaceDetail(RaceBase):
    """레이스 상세 조회 시 팀별 지출 포함"""
    expenses: list[ExpenseOut]

    model_config = {"from_attributes": True}


# ── Expense ───────────────────────────────────────────────────────────────────

class ExpenseOut(BaseModel):
    id:          str
    team_id:     str
    race_id:     str
    category:    ExpenseCategory
    amount:      float
    description: str
    source:      SourceType
    source_url:  Optional[str] = None

    model_config = {"from_attributes": True}


class ExpenseCreate(BaseModel):
    team_id:     str
    race_id:     str
    category:    ExpenseCategory
    amount:      float
    description: str
    source:      SourceType = "estimated"
    source_url:  Optional[str] = None

    @field_validator("amount")
    @classmethod
    def amount_must_be_positive(cls, v: float) -> float:
        if v <= 0:
            raise ValueError("amount는 0보다 커야 합니다")
        return v


class ExpenseUpdate(BaseModel):
    category:    Optional[ExpenseCategory] = None
    amount:      Optional[float] = None
    description: Optional[str] = None
    source:      Optional[SourceType] = None
    source_url:  Optional[str] = None


# ── Summary ───────────────────────────────────────────────────────────────────

class SeasonSummary(BaseModel):
    season:       int
    cost_cap:     float
    total_races:  int
    races_done:   int
    teams:        list[TeamSummary]


class RaceTimelineEntry(BaseModel):
    race_id:     str
    race_name:   str
    round:       int
    date:        date
    team_id:     str
    short_name:  str
    spent_race:  float   # 해당 레이스 지출
    spent_cumul: float   # 누적 지출
    remaining:   float   # 남은 budget


# 순환 참조 해결
TeamDetail.model_rebuild()
RaceDetail.model_rebuild()
