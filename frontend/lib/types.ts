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
  cap_spent: number;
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
  excluded_from_cap: boolean;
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

export interface CategoryVariance {
  category: ExpenseCategory;
  budgeted_season: number;
  budgeted_prorated: number;
  actual: number;
  variance_amount: number;
  variance_pct: number;
  is_favorable: boolean;
}

export interface TeamVariance {
  team_id: string;
  short_name: string;
  color: string;
  cap: number;
  categories: CategoryVariance[];
  total_budgeted_season: number;
  total_budgeted_prorated: number;
  total_actual: number;
  total_variance_amount: number;
  total_variance_pct: number;
  is_favorable: boolean;
}

export interface RollingForecastEntry {
  team_id: string;
  short_name: string;
  color: string;
  cap: number;
  cap_spent: number;
  races_done: number;
  races_remaining: number;
  total_races: number;
  avg_per_race_actual: number;
  allowed_per_race: number;
  projected_season_total: number;
  projected_over_cap: number;
  pace_ratio: number;
  status: "OVER_PACE" | "ON_PACE" | "UNDER_PACE";
  breach_at_race: number | null;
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

export type ComponentType = "ICE" | "TC" | "MGU_K" | "ES" | "CE" | "EXHAUST";

export interface ComponentUsageRecord {
  id: string;
  driver_id: string;
  component_type: ComponentType;
  race_id: string;
  unit_number: number;
  note: string | null;
}

export interface ComponentStatus {
  type: ComponentType;
  limit: number;
  used: number;
  remaining: number;
  penalty: boolean;
  penalty_units: number;
  usages: ComponentUsageRecord[];
}

export interface DriverComponentStatus {
  driver_id: string;
  driver_name: string;
  driver_number: number;
  team_id: string;
  team_short_name: string;
  team_color: string;
  components: ComponentStatus[];
}
