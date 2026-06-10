export const dynamic = "force-dynamic";

import Link from "next/link";
import { api } from "@/lib/api";
import { formatUSD, countryFlag } from "@/lib/utils";

export default async function RacesPage() {
  const [races, expenses, teams] = await Promise.all([
    api.races(),
    api.expenses(),
    api.teams(),
  ]);

  const today = new Date();

  // Total spending per race
  const raceTotals: Record<string, number> = {};
  for (const e of expenses) {
    raceTotals[e.race_id] = (raceTotals[e.race_id] ?? 0) + e.amount;
  }

  // Top spending team per race (by team total)
  const teamMap = Object.fromEntries(teams.map((t) => [t.id, t]));
  const raceTeamTotals: Record<string, Record<string, number>> = {};
  for (const e of expenses) {
    if (!raceTeamTotals[e.race_id]) raceTeamTotals[e.race_id] = {};
    raceTeamTotals[e.race_id][e.team_id] = (raceTeamTotals[e.race_id][e.team_id] ?? 0) + e.amount;
  }
  const raceTopTeam: Record<string, { name: string; color: string; amount: number }> = {};
  for (const [raceId, teamTotals] of Object.entries(raceTeamTotals)) {
    const [topTeamId, topAmount] = Object.entries(teamTotals).sort((a, b) => b[1] - a[1])[0];
    const t = teamMap[topTeamId];
    if (t) raceTopTeam[raceId] = { name: t.short_name, color: t.color, amount: topAmount };
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">2026 Race Calendar</h1>
      <p className="text-sm" style={{ color: "#6b7280" }}>{races.length} rounds total · {races.filter((r) => r.has_sprint).length} sprint weekends</p>

      <div className="space-y-2">
        {races.map((race) => {
          const raceDate = new Date(race.date);
          const isDone = raceDate < today;
          const isNext = !isDone && races.filter((r) => new Date(r.date) < today).length === races.indexOf(race) - 1;
          const total = raceTotals[race.id] ?? 0;
          const topTeam = raceTopTeam[race.id];

          return (
            <Link key={race.id} href={`/races/${race.id}`}>
              <div
                className="flex items-center gap-4 rounded-xl border px-5 py-4 transition-all hover:brightness-110"
                style={{
                  backgroundColor: isDone ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.015)",
                  borderColor: isDone ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.04)",
                  opacity: isDone ? 1 : 0.7,
                }}
              >
                {/* Round number */}
                <span className="font-mono text-xs w-8 text-center flex-shrink-0" style={{ color: "#6b7280" }}>
                  R{race.round.toString().padStart(2, "0")}
                </span>

                {/* Flag */}
                <span className="text-xl flex-shrink-0">{countryFlag(race.country)}</span>

                {/* Race name */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm truncate">{race.name}</p>
                    {race.has_sprint && (
                      <span className="text-xs px-1.5 py-0.5 rounded flex-shrink-0" style={{ backgroundColor: "rgba(251,191,36,0.15)", color: "#fbbf24" }}>
                        S
                      </span>
                    )}
                  </div>
                  <p className="text-xs truncate" style={{ color: "#6b7280" }}>{race.circuit}</p>
                </div>

                {/* Date */}
                <div className="text-right flex-shrink-0">
                  <p className="text-xs" style={{ color: "#9ca3af" }}>
                    {new Date(race.date).toLocaleDateString("en-GB", { month: "short", day: "numeric" })}
                  </p>
                  {isDone && total > 0 && (
                    <p className="font-mono text-xs font-semibold mt-0.5">{formatUSD(total, true)}</p>
                  )}
                </div>

                {/* Top spending team (completed races only) */}
                {isDone && topTeam && (
                  <div className="flex items-center gap-1.5 flex-shrink-0 w-20 justify-end">
                    <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: topTeam.color }} />
                    <span className="text-xs" style={{ color: "#9ca3af" }}>{topTeam.name}</span>
                  </div>
                )}

                {/* Status badge */}
                <div className="flex-shrink-0">
                  {isDone ? (
                    <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: "rgba(34,197,94,0.1)", color: "#4ade80" }}>Done</span>
                  ) : (
                    <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.05)", color: "#6b7280" }}>Upcoming</span>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
