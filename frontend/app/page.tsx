export const dynamic = "force-dynamic";

import { api } from "@/lib/api";
import { formatUSD } from "@/lib/utils";
import { TeamCard } from "@/components/TeamCard";
import { TimelineChart } from "@/components/TimelineChart";

export default async function DashboardPage() {
  const [summary, timeline] = await Promise.all([
    api.summary(),
    api.timeline(),
  ]);

  const progressPct = Math.round((summary.races_done / summary.total_races) * 100);

  return (
    <div className="space-y-8">
      {/* Season header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">2026 Season Budget Overview</h1>
          <p className="text-sm mt-1" style={{ color: "#6b7280" }}>
            {summary.races_done}R / {summary.total_races}R completed · Cost cap {formatUSD(summary.cost_cap, true)}
          </p>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <div className="w-32 h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "rgba(255,255,255,0.07)" }}>
            <div className="h-full rounded-full" style={{ width: `${progressPct}%`, backgroundColor: "#ef4444" }} />
          </div>
          <span style={{ color: "#9ca3af" }}>{progressPct}% complete</span>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Cost cap", value: formatUSD(summary.cost_cap, true) },
          { label: "Teams", value: `${summary.teams.length} teams` },
          { label: "Races completed", value: `${summary.races_done} / ${summary.total_races}` },
          { label: "Highest spender", value: summary.teams[0]?.short_name ?? "-", sub: formatUSD(summary.teams[0]?.total_spent ?? 0, true) },
        ].map((stat) => (
          <div key={stat.label} className="rounded-xl p-4 border" style={{ backgroundColor: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.07)" }}>
            <p className="text-xs mb-1" style={{ color: "#6b7280" }}>{stat.label}</p>
            <p className="text-xl font-bold">{stat.value}</p>
            {stat.sub && <p className="text-xs mt-0.5" style={{ color: "#9ca3af" }}>{stat.sub}</p>}
          </div>
        ))}
      </div>

      {/* Cumulative spending timeline */}
      <section className="rounded-xl border p-6" style={{ backgroundColor: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.07)" }}>
        <h2 className="text-base font-semibold mb-6">Cumulative spending by race</h2>
        <TimelineChart data={timeline} teams={summary.teams} />
      </section>

      {/* Team rankings */}
      <section>
        <h2 className="text-base font-semibold mb-4">Team budget usage</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {summary.teams.map((team, i) => (
            <TeamCard key={team.id} team={team} rank={i + 1} />
          ))}
        </div>
      </section>
    </div>
  );
}
