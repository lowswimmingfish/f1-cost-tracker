export type ExpenseCategory =
  | "race_operations"
  | "crash_damage"
  | "power_unit"
  | "aero_development"
  | "logistics"
  | "personnel";

export type SourceType = "official" | "reported" | "estimated";

export interface TeamSummary {
  id: string;
  name: string;
  short_name: string;
  color: string;
  season: number;
  base_cost_cap: number;
  note: string | null;
  total_spent: number;
  remaining: number;
  used_pct: number;
}

export interface Expense {
  id: string;
  team_id: string;
  race_id: string;
  category: ExpenseCategory;
  amount: number;
  description: string;
  source: SourceType;
  source_url: string | null;
}

export interface TeamDetail extends TeamSummary {
  expenses: Expense[];
}

export interface Race {
  id: string;
  season: number;
  round: number;
  name: string;
  circuit: string;
  country: string;
  date: string;
  has_sprint: boolean;
  is_cancelled: boolean;
}

export interface RaceDetail extends Race {
  expenses: Expense[];
}

export interface SeasonSummary {
  season: number;
  cost_cap: number;
  total_races: number;
  races_done: number;
  teams: TeamSummary[];
}

export interface TimelineEntry {
  race_id: string;
  race_name: string;
  round: number;
  date: string;
  team_id: string;
  short_name: string;
  spent_race: number;
  spent_cumul: number;
  remaining: number;
}
