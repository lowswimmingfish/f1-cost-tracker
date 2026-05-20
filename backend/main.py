import uuid
from contextlib import asynccontextmanager
from datetime import date
from typing import Optional

from fastapi import Depends, FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session, joinedload

from database import engine, get_db
from models import Base, Expense, Race, Team
from schemas import (
    ExpenseCreate,
    ExpenseOut,
    ExpenseUpdate,
    RaceDetail,
    RaceSummary,
    RaceTimelineEntry,
    SeasonSummary,
    TeamDetail,
    TeamSummary,
)

@asynccontextmanager
async def lifespan(app: FastAPI):
    # DB 테이블 생성
    Base.metadata.create_all(bind=engine)
    # 데이터가 없으면 자동 시드
    from database import SessionLocal
    db = SessionLocal()
    try:
        if db.query(Team).count() == 0:
            from seed import seed
            seed()
    finally:
        db.close()
    yield


app = FastAPI(title="F1 Cost Cap Tracker", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── 공통 헬퍼 ─────────────────────────────────────────────────────────────────

def _team_summary(team: Team) -> TeamSummary:
    spent = sum(e.amount for e in team.expenses)
    remaining = team.base_cost_cap - spent
    used_pct = round(spent / team.base_cost_cap * 100, 2) if team.base_cost_cap else 0
    return TeamSummary(
        **{c.name: getattr(team, c.name) for c in team.__table__.columns},
        total_spent=spent,
        remaining=remaining,
        used_pct=used_pct,
    )


def _get_team_or_404(team_id: str, db: Session) -> Team:
    team = db.query(Team).options(joinedload(Team.expenses)).filter(Team.id == team_id).first()
    if not team:
        raise HTTPException(status_code=404, detail=f"팀을 찾을 수 없습니다: {team_id}")
    return team


def _get_race_or_404(race_id: str, db: Session) -> Race:
    race = db.query(Race).options(joinedload(Race.expenses)).filter(Race.id == race_id).first()
    if not race:
        raise HTTPException(status_code=404, detail=f"레이스를 찾을 수 없습니다: {race_id}")
    return race


# ── Teams ─────────────────────────────────────────────────────────────────────

@app.get("/api/teams", response_model=list[TeamSummary], tags=["Teams"])
def list_teams(
    season: int = Query(2026),
    db: Session = Depends(get_db),
):
    """모든 팀 목록 + 지출 요약 (내림차순: 지출 많은 팀 순)"""
    teams = (
        db.query(Team)
        .options(joinedload(Team.expenses))
        .filter(Team.season == season)
        .all()
    )
    summaries = [_team_summary(t) for t in teams]
    return sorted(summaries, key=lambda t: t.total_spent, reverse=True)


@app.get("/api/teams/{team_id}", response_model=TeamDetail, tags=["Teams"])
def get_team(team_id: str, db: Session = Depends(get_db)):
    """팀 상세 + 레이스별 지출 내역"""
    team = _get_team_or_404(team_id, db)
    summary = _team_summary(team)
    return TeamDetail(
        **summary.model_dump(),
        expenses=[ExpenseOut.model_validate(e) for e in team.expenses],
    )


# ── Races ─────────────────────────────────────────────────────────────────────

@app.get("/api/races", response_model=list[RaceSummary], tags=["Races"])
def list_races(
    season: int = Query(2026),
    db: Session = Depends(get_db),
):
    """레이스 목록 (라운드 순)"""
    return (
        db.query(Race)
        .filter(Race.season == season)
        .order_by(Race.round)
        .all()
    )


@app.get("/api/races/{race_id}", response_model=RaceDetail, tags=["Races"])
def get_race(race_id: str, db: Session = Depends(get_db)):
    """레이스 상세 + 해당 레이스 전체 지출 내역"""
    race = _get_race_or_404(race_id, db)
    return RaceDetail(
        **{c.name: getattr(race, c.name) for c in race.__table__.columns},
        expenses=[ExpenseOut.model_validate(e) for e in race.expenses],
    )


# ── Expenses ──────────────────────────────────────────────────────────────────

@app.get("/api/expenses", response_model=list[ExpenseOut], tags=["Expenses"])
def list_expenses(
    team_id:  Optional[str] = Query(None),
    race_id:  Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    db: Session = Depends(get_db),
):
    """지출 목록 (team_id / race_id / category 필터 가능)"""
    q = db.query(Expense)
    if team_id:
        q = q.filter(Expense.team_id == team_id)
    if race_id:
        q = q.filter(Expense.race_id == race_id)
    if category:
        q = q.filter(Expense.category == category)
    return q.order_by(Expense.race_id, Expense.team_id).all()


@app.post("/api/expenses", response_model=ExpenseOut, status_code=201, tags=["Expenses"])
def create_expense(body: ExpenseCreate, db: Session = Depends(get_db)):
    """새 지출 항목 추가"""
    # 팀/레이스 존재 확인
    if not db.query(Team).filter(Team.id == body.team_id).first():
        raise HTTPException(status_code=404, detail=f"팀을 찾을 수 없습니다: {body.team_id}")
    if not db.query(Race).filter(Race.id == body.race_id).first():
        raise HTTPException(status_code=404, detail=f"레이스를 찾을 수 없습니다: {body.race_id}")

    expense = Expense(id=f"e{uuid.uuid4().hex[:8]}", **body.model_dump())
    db.add(expense)
    db.commit()
    db.refresh(expense)
    return expense


@app.put("/api/expenses/{expense_id}", response_model=ExpenseOut, tags=["Expenses"])
def update_expense(expense_id: str, body: ExpenseUpdate, db: Session = Depends(get_db)):
    """지출 항목 수정"""
    expense = db.query(Expense).filter(Expense.id == expense_id).first()
    if not expense:
        raise HTTPException(status_code=404, detail=f"지출 항목을 찾을 수 없습니다: {expense_id}")

    for field, value in body.model_dump(exclude_none=True).items():
        setattr(expense, field, value)
    db.commit()
    db.refresh(expense)
    return expense


@app.delete("/api/expenses/{expense_id}", status_code=204, tags=["Expenses"])
def delete_expense(expense_id: str, db: Session = Depends(get_db)):
    """지출 항목 삭제"""
    expense = db.query(Expense).filter(Expense.id == expense_id).first()
    if not expense:
        raise HTTPException(status_code=404, detail=f"지출 항목을 찾을 수 없습니다: {expense_id}")
    db.delete(expense)
    db.commit()


# ── Summary ───────────────────────────────────────────────────────────────────

@app.get("/api/summary", response_model=SeasonSummary, tags=["Summary"])
def get_season_summary(
    season: int = Query(2026),
    db: Session = Depends(get_db),
):
    """시즌 전체 요약: 팀별 지출 현황"""
    teams = (
        db.query(Team)
        .options(joinedload(Team.expenses))
        .filter(Team.season == season)
        .all()
    )
    today = date.today()
    total_races = db.query(Race).filter(Race.season == season, Race.is_cancelled == False).count()
    races_done = (
        db.query(Race)
        .filter(Race.season == season, Race.date <= today, Race.is_cancelled == False)
        .count()
    )
    cost_cap = teams[0].base_cost_cap if teams else 0

    return SeasonSummary(
        season=season,
        cost_cap=cost_cap,
        total_races=total_races,
        races_done=races_done,
        teams=sorted([_team_summary(t) for t in teams], key=lambda t: t.total_spent, reverse=True),
    )


@app.get("/api/summary/timeline", response_model=list[RaceTimelineEntry], tags=["Summary"])
def get_timeline(
    season: int = Query(2026),
    team_id: Optional[str] = Query(None, description="특정 팀만 필터 (미지정 시 전체)"),
    db: Session = Depends(get_db),
):
    """레이스별 누적 지출 타임라인 (프론트 차트용)"""
    races = (
        db.query(Race)
        .filter(Race.season == season, Race.is_cancelled == False)
        .order_by(Race.round)
        .all()
    )
    teams = db.query(Team).filter(Team.season == season).all()
    if team_id:
        teams = [t for t in teams if t.id == team_id]

    # 팀별 누적 지출 추적
    cumul: dict[str, float] = {t.id: 0.0 for t in teams}
    result: list[RaceTimelineEntry] = []

    for race in races:
        expenses_this_race = (
            db.query(Expense).filter(Expense.race_id == race.id).all()
        )
        race_spend_by_team: dict[str, float] = {}
        for e in expenses_this_race:
            race_spend_by_team[e.team_id] = race_spend_by_team.get(e.team_id, 0) + e.amount

        for team in teams:
            spent_race = race_spend_by_team.get(team.id, 0)
            cumul[team.id] += spent_race
            result.append(
                RaceTimelineEntry(
                    race_id=race.id,
                    race_name=race.name,
                    round=race.round,
                    date=race.date,
                    team_id=team.id,
                    short_name=team.short_name,
                    spent_race=spent_race,
                    spent_cumul=cumul[team.id],
                    remaining=team.base_cost_cap - cumul[team.id],
                )
            )

    return result
