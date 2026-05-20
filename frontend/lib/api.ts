import type { Expense, Race, RaceDetail, SeasonSummary, TeamDetail, TeamSummary, TimelineEntry } from "./types";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { next: { revalidate: 60 } });
  if (!res.ok) throw new Error(`API error ${res.status}: ${path}`);
  return res.json() as Promise<T>;
}

export const api = {
  summary: ()                          => get<SeasonSummary>("/api/summary"),
  teams:   ()                          => get<TeamSummary[]>("/api/teams"),
  team:    (id: string)                => get<TeamDetail>(`/api/teams/${id}`),
  races:   ()                          => get<Race[]>("/api/races"),
  race:    (id: string)                => get<RaceDetail>(`/api/races/${id}`),
  expenses:(params?: Record<string, string>) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return get<Expense[]>(`/api/expenses${qs}`);
  },
  timeline:(teamId?: string)           => {
    const qs = teamId ? `?team_id=${teamId}` : "";
    return get<TimelineEntry[]>(`/api/summary/timeline${qs}`);
  },
};
