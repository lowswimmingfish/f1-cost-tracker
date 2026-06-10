export const dynamic = "force-dynamic";

import { api } from "@/lib/api";
import { formatUSD, CATEGORY_LABEL } from "@/lib/utils";
import type { TeamVariance, RollingForecastEntry } from "@/lib/types";

const CATEGORIES = ["race_operations", "aero_development", "personnel", "power_unit", "logistics", "crash_damage"];

function VarianceBadge({ amount, pct, favorable }: { amount: number; pct: number; favorable: boolean }) {
  const color = favorable ? "#10b981" : "#ef4444";
  const bg    = favorable ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)";
  const sign  = favorable ? "▲" : "▼";
  return (
    <div style={{ color, fontSize: 11 }}>
      <span style={{ backgroundColor: bg, padding: "1px 5px", borderRadius: 4 }}>
        {sign} {formatUSD(Math.abs(amount), true)} ({Math.abs(pct).toFixed(1)}%)
      </span>
    </div>
  );
}

function StatusChip({ status }: { status: RollingForecastEntry["status"] }) {
  const cfg = {
    OVER_PACE:  { label: "Over pace", bg: "rgba(239,68,68,0.12)",  color: "#ef4444" },
    ON_PACE:    { label: "On pace",   bg: "rgba(34,197,94,0.12)",   color: "#4ade80" },
    UNDER_PACE: { label: "Under pace", bg: "rgba(59,130,246,0.12)",  color: "#60a5fa" },
  }[status];
  return (
    <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ backgroundColor: cfg.bg, color: cfg.color }}>
      {cfg.label}
    </span>
  );
}

export default async function VariancePage() {
  const [variance, forecast] = await Promise.all([api.variance(), api.forecast()]);

  const races_done      = forecast[0]?.races_done ?? 0;
  const total_races     = forecast[0]?.total_races ?? 21;
  const races_remaining = forecast[0]?.races_remaining ?? 0;
  const prorate_pct     = Math.round(races_done / total_races * 100);

  return (
    <div className="space-y-10">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Financial Analysis</h1>
        <p className="text-sm mt-1" style={{ color: "#6b7280" }}>
          R{races_done}/{total_races} completed · {prorate_pct}% of season elapsed · Prorated budget matching principle applied
        </p>
      </div>

      {/* ── Section 1: Budget vs Actual Variance ── */}
      <section>
        <div className="flex items-center gap-3 mb-5">
          <h2 className="text-lg font-semibold">Budget vs Actual Variance Analysis</h2>
          <span className="text-xs px-2 py-0.5 rounded" style={{ backgroundColor: "rgba(255,255,255,0.06)", color: "#9ca3af" }}>
            Budget vs Actual Variance
          </span>
        </div>
        <p className="text-xs mb-5" style={{ color: "#6b7280" }}>
          Prorated budget = season budget × (races completed / total races). Positive variance (▲) = savings, negative (▼) = overspend.
        </p>

        {/* Variance table */}
        <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "rgba(255,255,255,0.07)" }}>
          <table className="w-full text-xs">
            <thead>
              <tr style={{ backgroundColor: "rgba(255,255,255,0.04)", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                <th className="text-left px-4 py-3 font-medium uppercase tracking-wider sticky left-0" style={{ color: "#6b7280", backgroundColor: "rgba(10,10,15,0.95)", minWidth: 120 }}>Team</th>
                {CATEGORIES.map(cat => (
                  <th key={cat} className="text-center px-3 py-3 font-medium uppercase tracking-wider" style={{ color: "#6b7280", minWidth: 130 }}>
                    {CATEGORY_LABEL[cat]}
                  </th>
                ))}
                <th className="text-center px-4 py-3 font-medium uppercase tracking-wider" style={{ color: "#9ca3af", minWidth: 150 }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {variance.map((team, i) => {
                const catMap = Object.fromEntries(team.categories.map(c => [c.category, c]));
                return (
                  <tr key={team.team_id} style={{ borderBottom: i < variance.length - 1 ? "1px solid rgba(255,255,255,0.04)" : undefined }}>
                    {/* Team name */}
                    <td className="px-4 py-3 sticky left-0" style={{ backgroundColor: "rgba(10,10,15,0.95)" }}>
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: team.color }} />
                        <span className="font-medium text-sm">{team.short_name}</span>
                      </div>
                    </td>

                    {/* By category */}
                    {CATEGORIES.map(cat => {
                      const c = catMap[cat];
                      if (!c) return <td key={cat} className="px-3 py-3 text-center" style={{ color: "#4b5563" }}>—</td>;
                      return (
                        <td key={cat} className="px-3 py-3">
                          <div className="space-y-1">
                            <div className="text-center" style={{ color: "#d1d5db" }}>{formatUSD(c.actual, true)}</div>
                            <div className="text-center" style={{ color: "#6b7280" }}>/ {formatUSD(c.budgeted_prorated, true)}</div>
                            <div className="flex justify-center">
                              <VarianceBadge amount={c.variance_amount} pct={c.variance_pct} favorable={c.is_favorable} />
                            </div>
                          </div>
                        </td>
                      );
                    })}

                    {/* Total */}
                    <td className="px-4 py-3 text-center">
                      <div className="space-y-1">
                        <div className="font-semibold" style={{ color: "#f1f5f9" }}>{formatUSD(team.total_actual, true)}</div>
                        <div style={{ color: "#6b7280" }}>/ {formatUSD(team.total_budgeted_prorated, true)}</div>
                        <VarianceBadge amount={team.total_variance_amount} pct={team.total_variance_pct} favorable={team.is_favorable} />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-6 mt-3 text-xs" style={{ color: "#6b7280" }}>
          <span>Actual / Prorated budget</span>
          <span style={{ color: "#10b981" }}>▲ Favorable (savings)</span>
          <span style={{ color: "#ef4444" }}>▼ Unfavorable (overspend)</span>
        </div>
      </section>

      {/* ── Section 2: Rolling Forecast ── */}
      <section>
        <div className="flex items-center gap-3 mb-5">
          <h2 className="text-lg font-semibold">Rolling Forecast</h2>
          <span className="text-xs px-2 py-0.5 rounded" style={{ backgroundColor: "rgba(255,255,255,0.06)", color: "#9ca3af" }}>
            Rolling Forecast
          </span>
        </div>
        <p className="text-xs mb-5" style={{ color: "#6b7280" }}>
          Season-end projection based on current average spend pace applied to remaining {races_remaining} races.
          Allowed pace = remaining budget ÷ remaining races.
        </p>

        <div className="rounded-xl border overflow-hidden" style={{ borderColor: "rgba(255,255,255,0.07)" }}>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ backgroundColor: "rgba(255,255,255,0.04)", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
                {["Team", "Cap used", "Current pace/race", "Allowed pace/race", "Pace ratio", "Season-end forecast", "Status"].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium uppercase tracking-wider" style={{ color: "#6b7280" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {forecast.map((f, i) => {
                const capPct = (f.cap_spent / f.cap * 100).toFixed(1);
                const projPct = (f.projected_season_total / f.cap * 100).toFixed(1);
                const overCap = f.projected_over_cap > 0;
                return (
                  <tr key={f.team_id} style={{ borderBottom: i < forecast.length - 1 ? "1px solid rgba(255,255,255,0.04)" : undefined }}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: f.color }} />
                        <span className="font-medium">{f.short_name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm font-mono">{formatUSD(f.cap_spent, true)}</div>
                      <div className="text-xs mt-0.5" style={{ color: "#6b7280" }}>{capPct}% used</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-sm">{formatUSD(f.avg_per_race_actual, true)}</td>
                    <td className="px-4 py-3 font-mono text-sm" style={{ color: "#9ca3af" }}>{formatUSD(f.allowed_per_race, true)}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div
                          className="h-1.5 rounded-full flex-1 max-w-20 overflow-hidden"
                          style={{ backgroundColor: "rgba(255,255,255,0.07)" }}
                        >
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(f.pace_ratio * 100, 100)}%`,
                              backgroundColor: f.status === "OVER_PACE" ? "#ef4444" : f.status === "UNDER_PACE" ? "#60a5fa" : "#4ade80",
                            }}
                          />
                        </div>
                        <span className="text-xs font-mono" style={{ color: "#9ca3af" }}>{(f.pace_ratio * 100).toFixed(0)}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-mono text-sm" style={{ color: overCap ? "#ef4444" : "#f1f5f9" }}>
                        {formatUSD(f.projected_season_total, true)}
                      </div>
                      <div className="text-xs mt-0.5" style={{ color: overCap ? "#ef4444" : "#6b7280" }}>
                        {overCap
                          ? `Cap breach at R${f.breach_at_race} (+${formatUSD(f.projected_over_cap, true)})`
                          : `${projPct}% projected use`}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <StatusChip status={f.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
