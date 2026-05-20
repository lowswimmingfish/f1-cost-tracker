from sqlalchemy import Column, String, Integer, Float, Boolean, Date, ForeignKey, Enum
from sqlalchemy.orm import relationship, declarative_base

Base = declarative_base()

EXPENSE_CATEGORIES = [
    "race_operations",   # 레이스 기본 운영비 (타이어, 연료, 피트 장비 등)
    "crash_damage",      # 충돌/사고로 인한 부품 수리/교체
    "power_unit",        # 엔진/PU 교체 (패널티 포함)
    "aero_development",  # 공력 개발 (풍동, CFD)
    "logistics",         # 물류/운송
    "personnel",         # 인건비 (cap 외 항목 - 추적용)
]

SOURCE_TYPES = ["official", "reported", "estimated"]


class Team(Base):
    __tablename__ = "teams"

    id            = Column(String, primary_key=True)   # ex) "red_bull"
    name          = Column(String, nullable=False)
    short_name    = Column(String, nullable=False)
    color         = Column(String, nullable=False)      # hex color
    season        = Column(Integer, nullable=False)
    base_cost_cap = Column(Float, nullable=False)       # USD

    expenses = relationship("Expense", back_populates="team")

    @property
    def total_spent(self):
        return sum(e.amount for e in self.expenses)

    @property
    def remaining(self):
        return self.base_cost_cap - self.total_spent


class Race(Base):
    __tablename__ = "races"

    id         = Column(String, primary_key=True)       # ex) "r01"
    season     = Column(Integer, nullable=False)
    round      = Column(Integer, nullable=False)
    name       = Column(String, nullable=False)
    circuit    = Column(String, nullable=False)
    country    = Column(String(2), nullable=False)      # ISO 3166-1 alpha-2
    date         = Column(Date, nullable=False)
    has_sprint   = Column(Boolean, default=False)
    is_cancelled = Column(Boolean, default=False)  # ex) 2026 바레인/사우디 취소

    expenses = relationship("Expense", back_populates="race")


class Expense(Base):
    __tablename__ = "expenses"

    id          = Column(String, primary_key=True)
    team_id     = Column(String, ForeignKey("teams.id"), nullable=False)
    race_id     = Column(String, ForeignKey("races.id"), nullable=False)
    category    = Column(Enum(*EXPENSE_CATEGORIES, name="expense_category"), nullable=False)
    amount      = Column(Float, nullable=False)          # USD
    description = Column(String, nullable=False)
    source      = Column(Enum(*SOURCE_TYPES, name="source_type"), nullable=False, default="estimated")
    source_url  = Column(String, nullable=True)

    team = relationship("Team", back_populates="expenses")
    race = relationship("Race", back_populates="expenses")
