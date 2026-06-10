#!/usr/bin/env python3
"""
F1 Cost Tracker - 레이스 후 지출 자동 업데이트 스크립트
각 GP 결과를 검색하고 API를 통해 데이터베이스에 추가합니다.

사용법:
  python3 update_race_expenses.py --round 5
  python3 update_race_expenses.py --auto   (다음 업데이트 필요한 라운드 자동 감지)
"""

import argparse
import json
import os
import sys
import requests
from datetime import date, datetime

API_BASE = os.environ.get("F1_API_BASE", "https://backend-production-07e1d8.up.railway.app")

RACE_CALENDAR_2026 = [
    {"round": 1,  "race_id": "r01", "name": "Australian Grand Prix",      "date": "2026-03-08", "team_ids": ["red_bull","ferrari","mercedes","mclaren","aston_martin","alpine","williams","racing_bulls","haas","audi","cadillac"]},
    {"round": 2,  "race_id": "r02", "name": "Chinese Grand Prix",          "date": "2026-03-15", "team_ids": ["red_bull","ferrari","mercedes","mclaren","aston_martin","alpine","williams","racing_bulls","haas","audi","cadillac"]},
    {"round": 3,  "race_id": "r03", "name": "Japanese Grand Prix",         "date": "2026-03-29", "team_ids": ["red_bull","ferrari","mercedes","mclaren","aston_martin","alpine","williams","racing_bulls","haas","audi","cadillac"]},
    {"round": 4,  "race_id": "r04", "name": "Miami Grand Prix",            "date": "2026-05-03", "team_ids": ["red_bull","ferrari","mercedes","mclaren","aston_martin","alpine","williams","racing_bulls","haas","audi","cadillac"]},
    {"round": 5,  "race_id": "r05", "name": "Canadian Grand Prix",         "date": "2026-05-24", "team_ids": ["red_bull","ferrari","mercedes","mclaren","aston_martin","alpine","williams","racing_bulls","haas","audi","cadillac"]},
    {"round": 6,  "race_id": "r06", "name": "Monaco Grand Prix",           "date": "2026-06-07", "team_ids": ["red_bull","ferrari","mercedes","mclaren","aston_martin","alpine","williams","racing_bulls","haas","audi","cadillac"]},
    {"round": 7,  "race_id": "r07", "name": "Spanish Grand Prix",          "date": "2026-06-13", "team_ids": ["red_bull","ferrari","mercedes","mclaren","aston_martin","alpine","williams","racing_bulls","haas","audi","cadillac"]},
    {"round": 8,  "race_id": "r08", "name": "Austrian Grand Prix",         "date": "2026-06-28", "team_ids": ["red_bull","ferrari","mercedes","mclaren","aston_martin","alpine","williams","racing_bulls","haas","audi","cadillac"]},
    {"round": 9,  "race_id": "r09", "name": "British Grand Prix",          "date": "2026-07-05", "team_ids": ["red_bull","ferrari","mercedes","mclaren","aston_martin","alpine","williams","racing_bulls","haas","audi","cadillac"]},
    {"round": 10, "race_id": "r10", "name": "Belgian Grand Prix",          "date": "2026-07-19", "team_ids": ["red_bull","ferrari","mercedes","mclaren","aston_martin","alpine","williams","racing_bulls","haas","audi","cadillac"]},
    {"round": 11, "race_id": "r11", "name": "Hungarian Grand Prix",        "date": "2026-07-26", "team_ids": ["red_bull","ferrari","mercedes","mclaren","aston_martin","alpine","williams","racing_bulls","haas","audi","cadillac"]},
    {"round": 12, "race_id": "r12", "name": "Dutch Grand Prix",            "date": "2026-08-23", "team_ids": ["red_bull","ferrari","mercedes","mclaren","aston_martin","alpine","williams","racing_bulls","haas","audi","cadillac"]},
    {"round": 13, "race_id": "r13", "name": "Italian Grand Prix",          "date": "2026-09-06", "team_ids": ["red_bull","ferrari","mercedes","mclaren","aston_martin","alpine","williams","racing_bulls","haas","audi","cadillac"]},
    {"round": 14, "race_id": "r14", "name": "Azerbaijan Grand Prix",       "date": "2026-09-26", "team_ids": ["red_bull","ferrari","mercedes","mclaren","aston_martin","alpine","williams","racing_bulls","haas","audi","cadillac"]},
    {"round": 15, "race_id": "r15", "name": "Singapore Grand Prix",        "date": "2026-10-11", "team_ids": ["red_bull","ferrari","mercedes","mclaren","aston_martin","alpine","williams","racing_bulls","haas","audi","cadillac"]},
    {"round": 16, "race_id": "r16", "name": "United States Grand Prix",    "date": "2026-10-25", "team_ids": ["red_bull","ferrari","mercedes","mclaren","aston_martin","alpine","williams","racing_bulls","haas","audi","cadillac"]},
    {"round": 17, "race_id": "r17", "name": "Mexico City Grand Prix",      "date": "2026-11-01", "team_ids": ["red_bull","ferrari","mercedes","mclaren","aston_martin","alpine","williams","racing_bulls","haas","audi","cadillac"]},
    {"round": 18, "race_id": "r18", "name": "São Paulo Grand Prix",        "date": "2026-11-08", "team_ids": ["red_bull","ferrari","mercedes","mclaren","aston_martin","alpine","williams","racing_bulls","haas","audi","cadillac"]},
    {"round": 19, "race_id": "r19", "name": "Las Vegas Grand Prix",        "date": "2026-11-21", "team_ids": ["red_bull","ferrari","mercedes","mclaren","aston_martin","alpine","williams","racing_bulls","haas","audi","cadillac"]},
    {"round": 20, "race_id": "r20", "name": "Qatar Grand Prix",            "date": "2026-11-29", "team_ids": ["red_bull","ferrari","mercedes","mclaren","aston_martin","alpine","williams","racing_bulls","haas","audi","cadillac"]},
    {"round": 21, "race_id": "r21", "name": "Abu Dhabi Grand Prix",        "date": "2026-12-06", "team_ids": ["red_bull","ferrari","mercedes","mclaren","aston_martin","alpine","williams","racing_bulls","haas","audi","cadillac"]},
]

TEAM_BASE_OPS = {
    "red_bull": 4200000, "ferrari": 4200000, "mercedes": 4300000,
    "mclaren": 4100000, "aston_martin": 3900000, "alpine": 3800000,
    "williams": 3700000, "racing_bulls": 3700000, "haas": 3600000,
    "audi": 3700000, "cadillac": 3500000,
}


def get_existing_race_ids():
    """API에서 이미 데이터가 있는 race_id 목록 조회"""
    resp = requests.get(f"{API_BASE}/api/expenses", timeout=10)
    resp.raise_for_status()
    expenses = resp.json()
    return set(e["race_id"] for e in expenses)


def post_expense(expense: dict) -> dict:
    resp = requests.post(f"{API_BASE}/api/expenses", json=expense, timeout=10)
    resp.raise_for_status()
    return resp.json()


def add_race_operations(race: dict, next_id_start: int) -> int:
    """모든 팀 기본 레이스 운영비 추가, 다음 id 반환"""
    race_name = race["name"].replace(" Grand Prix", " GP")
    i = next_id_start
    for team_id in race["team_ids"]:
        expense = {
            "team_id": team_id,
            "race_id": race["race_id"],
            "category": "race_operations",
            "amount": TEAM_BASE_OPS[team_id],
            "description": f"{race_name} - Base race operations",
            "source": "estimated",
        }
        result = post_expense(expense)
        print(f"  ✓ {team_id} race_operations: ${TEAM_BASE_OPS[team_id]:,}")
        i += 1
    return i


def add_incident(race_id: str, team_id: str, category: str, amount: int, description: str) -> dict:
    expense = {
        "team_id": team_id,
        "race_id": race_id,
        "category": category,
        "amount": amount,
        "description": description,
        "source": "reported",
    }
    result = post_expense(expense)
    print(f"  ✓ {team_id} {category}: ${amount:,} — {description[:60]}")
    return result


def get_next_expense_number() -> int:
    resp = requests.get(f"{API_BASE}/api/expenses", timeout=10)
    resp.raise_for_status()
    expenses = resp.json()
    if not expenses:
        return 1
    nums = []
    for e in expenses:
        eid = e.get("id", "e000")
        try:
            nums.append(int(eid.replace("e", "")))
        except ValueError:
            pass
    return max(nums) + 1 if nums else 1


def find_next_race_to_update() -> dict | None:
    existing = get_existing_race_ids()
    today = date.today()
    for race in RACE_CALENDAR_2026:
        race_date = datetime.strptime(race["date"], "%Y-%m-%d").date()
        # 레이스 당일 다음날부터 업데이트 가능
        if race["race_id"] not in existing and race_date < today:
            return race
    return None


def main():
    parser = argparse.ArgumentParser(description="F1 Cost Tracker 레이스 지출 업데이트")
    parser.add_argument("--round", type=int, help="업데이트할 라운드 번호 (예: 5)")
    parser.add_argument("--auto", action="store_true", help="아직 미업데이트된 가장 최근 라운드 자동 감지")
    parser.add_argument("--list", action="store_true", help="현재 업데이트 상태 조회")
    args = parser.parse_args()

    if args.list:
        existing = get_existing_race_ids()
        today = date.today()
        print("\n2026 F1 시즌 업데이트 현황:")
        for race in RACE_CALENDAR_2026:
            race_date = datetime.strptime(race["date"], "%Y-%m-%d").date()
            status = "✓ 완료" if race["race_id"] in existing else ("⏳ 대기중" if race_date > today else "❌ 미업데이트")
            print(f"  R{race['round']:02d} {race['name']}: {status}")
        return

    if args.auto:
        race = find_next_race_to_update()
        if not race:
            print("모든 완료된 레이스 데이터가 최신 상태입니다.")
            return
        round_num = race["round"]
        print(f"자동 감지: R{round_num} {race['name']} 업데이트 필요")
    elif args.round:
        round_num = args.round
        race = next((r for r in RACE_CALENDAR_2026 if r["round"] == round_num), None)
        if not race:
            print(f"R{round_num}을 찾을 수 없습니다.")
            sys.exit(1)
    else:
        parser.print_help()
        return

    existing = get_existing_race_ids()
    if race["race_id"] in existing:
        print(f"R{round_num} {race['name']} 데이터가 이미 존재합니다.")
        return

    print(f"\nR{round_num} {race['name']} ({race['date']}) 업데이트 시작...")
    print("기본 레이스 운영비 추가 중...")
    add_race_operations(race, get_next_expense_number())
    print(f"\nR{round_num} 업데이트 완료. 사고/리타이어 데이터는 Claude Code 에이전트가 검색 후 추가합니다.")


if __name__ == "__main__":
    main()
