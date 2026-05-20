"""
JSON 시드 데이터를 SQLite DB에 적재하는 스크립트.
백엔드 디렉토리에서 실행: python seed.py
"""
import json
import sys
from datetime import date
from pathlib import Path

from database import SessionLocal, engine
from models import Base, Expense, Race, Team

DATA_DIR = Path(__file__).parent.parent / "data"


def load_json(filename: str) -> list[dict]:
    path = DATA_DIR / filename
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    # 기존 데이터 초기화 (재실행 시 중복 방지)
    db.query(Expense).delete()
    db.query(Race).delete()
    db.query(Team).delete()
    db.commit()

    # Teams
    teams_data = load_json("teams.json")
    for t in teams_data:
        db.add(Team(
            id=t["id"],
            name=t["name"],
            short_name=t["short_name"],
            color=t["color"],
            season=t["season"],
            base_cost_cap=t["base_cost_cap"],
        ))
    db.commit()
    print(f"✓ Teams: {len(teams_data)}개 적재")

    # Races
    races_data = load_json("races_2026.json")
    for r in races_data:
        db.add(Race(
            id=r["id"],
            season=r["season"],
            round=r["round"],
            name=r["name"],
            circuit=r["circuit"],
            country=r["country"],
            date=date.fromisoformat(r["date"]),
            has_sprint=r.get("has_sprint", False),
            is_cancelled=r.get("is_cancelled", False),
        ))
    db.commit()
    print(f"✓ Races: {len(races_data)}개 적재")

    # Expenses
    expenses_data = load_json("expenses_2026.json")
    skipped = 0
    for e in expenses_data:
        # 참조 무결성 확인
        if not db.query(Team).filter(Team.id == e["team_id"]).first():
            print(f"  ⚠ 건너뜀: team_id '{e['team_id']}' 없음 (id={e['id']})")
            skipped += 1
            continue
        if not db.query(Race).filter(Race.id == e["race_id"]).first():
            print(f"  ⚠ 건너뜀: race_id '{e['race_id']}' 없음 (id={e['id']})")
            skipped += 1
            continue
        db.add(Expense(
            id=e["id"],
            team_id=e["team_id"],
            race_id=e["race_id"],
            category=e["category"],
            amount=e["amount"],
            description=e["description"],
            source=e.get("source", "estimated"),
            source_url=e.get("source_url"),
        ))
    db.commit()
    print(f"✓ Expenses: {len(expenses_data) - skipped}개 적재 (건너뜀: {skipped}개)")

    db.close()
    print("\n시드 완료.")


if __name__ == "__main__":
    seed()
