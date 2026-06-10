export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { formatUSD, countryFlag, CATEGORY_LABEL, CATEGORY_COLOR } from "@/lib/utils";
import { ExpenseTable } from "@/components/ExpenseTable";

export default async function RaceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [race, teams] = await Promise.all([
    api.race(id).catch(() => null),
    api.teams(),
  ]);

  if (!race) notFound();

  const teamMap = Object.fromEntries(teams.map((t) => [t.id, t]));
  const teamNames = Object.fromEntries(teams.map((t) => [t.id, t.short_name]));

  // Per-team spending totals
  const teamTotals: Record<string, number> = {};
  for (const e of race.expenses) {
    teamTotals[e.team_id] = (teamTotals[e.team_id] ?? 0) + e.amount;
  }
  const sortedTeams = Object.entries(teamTotals).sort((a, b) => b[1] - a[1]);

  // Category totals
  const catTotals: Record<string, number> = {};
  for (const e of race.expenses) {
    catTotals[e.category] = (catTotals[e.category] ?? 0) + e.amount;
  }

  const totalSpent = race.expenses.reduce((s, e) => s + e.amount, 0);
  const isDone = new Date(race.date) < new Date();

  return (
    <div className="space-y-8">
      {/* Breadcrumb */}
      <nav className="text-sm" style={{ color: "#6b7280" }}>
        <Link href="/races" className="hover:text-white transition-colors">Races</Link>
        <span className="mx-2">/</span>
        <span style={{ color: "#f1f5f9" }}>{race.name}</span>
      </nav>

      {/* Header */}
      <div className="flex items-start gap-4">
        <span className="text-4xl">{countryFlag(race.country)}</span>
        <div>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold">{race.name}</h1>
            <span className="text-sm px-2 py-0.5 rounded font-mono" style={{ backgroundColor: "rgba(255,255,255,0.05)", color: "#9ca3af" }}>
              R{race.round.toString().padStart(2, "0")}
            </span>
            {race.has_sprint && (
              <span className="text-sm px-2 py-0.5 rounded" style={{ backgroundColor: "rgba(251,191,36,0.15)", color: "#fbbf24" }}>
                Sprint weekend
              </span>
            )}
            {isDone ? (
              <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: "rgba(34,197,94,0.1)", color: "#4ade80" }}>Done</span>
            ) : (
              <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.05)", color: "#6b7280" }}>Upcoming</span>
            )}
          </div>
          <p className="text-sm mt-1" style={{ color: "#6b7280" }}>
            {race.circuit} · {new Date(race.date).toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" })}
          </p>
        </div>
      </div>

      {isDone && race.expenses.length > 0 ? (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="rounded-xl p-4 border" style={{ backgroundColor: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.07)" }}>
              <p className="text-xs mb-1" style={{ color: "#6b7280" }}>Total recorded spending</p>
              <p className="text-xl font-bold font-mono">{formatUSD(totalSpent, true)}</p>
            </div>
            <div className="rounded-xl p-4 border" style={{ backgroundColor: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.07)" }}>
              <p className="text-xs mb-1" style={{ color: "#6b7280" }}>Expense line items</p>
              <p className="text-xl font-bold">{race.expenses.length}</p>
            </div>
            <div className="rounded-xl p-4 border" style={{ backgroundColor: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.07)" }}>
              <p className="text-xs mb-1" style={{ color: "#6b7280" }}>Teams with spending</p>
              <p className="text-xl font-bold">{sortedTeams.length}</p>
            </div>
          </div>

          {/* Per-team spending bars */}
          <section>
            <h2 className="text-base font-semibold mb-4">Spending by team</h2>
            <div className="space-y-2">
              {sortedTeams.map(([tid, amt]) => {
                const team = teamMap[tid];
                if (!team) return null;
                const pct = (amt / totalSpent) * 100;
                return (
                  <Link key={tid} href={`/teams/${tid}`}>
                    <div className="flex items-center gap-4 rounded-lg px-4 py-3 hover:bg-white/5 transition-colors">
                      <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: team.color }} />
                      <span className="text-sm w-24 flex-shrink-0">{team.short_name}</span>
                      <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "rgba(255,255,255,0.07)" }}>
                        <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: team.color }} />
                      </div>
                      <span className="font-mono text-sm w-24 text-right">{formatUSD(amt, true)}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>

          {/* By category */}
          <section>
            <h2 className="text-base font-semibold mb-4">Spending by category</h2>
            <div className="flex flex-wrap gap-2">
              {Object.entries(catTotals).sort((a, b) => b[1] - a[1]).map(([cat, amt]) => (
                <div key={cat} className="flex items-center gap-2 px-3 py-2 rounded-lg border" style={{ borderColor: "rgba(255,255,255,0.07)", backgroundColor: "rgba(255,255,255,0.02)" }}>
                  <div className="w-2 h-2 rounded-full" style={{ backgroundColor: CATEGORY_COLOR[cat] }} />
                  <span className="text-xs" style={{ color: "#9ca3af" }}>{CATEGORY_LABEL[cat]}</span>
                  <span className="font-mono text-sm font-semibold">{formatUSD(amt, true)}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Expense detail table */}
          <section>
            <h2 className="text-base font-semibold mb-4">Expense detail</h2>
            <ExpenseTable expenses={race.expenses} showRace={false} showTeam teams={teamNames} />
          </section>
        </>
      ) : (
        <div className="text-center py-20" style={{ color: "#6b7280" }}>
          <p className="text-4xl mb-4">🏎</p>
          <p>{isDone ? "No spending data for this race." : "This race has not taken place yet."}</p>
        </div>
      )}
    </div>
  );
}
