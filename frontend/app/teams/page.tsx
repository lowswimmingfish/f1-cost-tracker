export const dynamic = "force-dynamic";

import Link from "next/link";
import { api } from "@/lib/api";
import { formatUSD, CATEGORY_LABEL, CATEGORY_COLOR } from "@/lib/utils";
import { CostCapBar } from "@/components/CostCapBar";
import type { Expense } from "@/lib/types";

export default async function TeamsPage() {
  const [teams, expenses] = await Promise.all([api.teams(), api.expenses()]);

  // Per-team category breakdown
  const breakdown: Record<string, Record<string, number>> = {};
  for (const e of expenses) {
    if (!breakdown[e.team_id]) breakdown[e.team_id] = {};
    breakdown[e.team_id][e.category] = (breakdown[e.team_id][e.category] ?? 0) + e.amount;
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Team Budgets</h1>

      <div className="space-y-3">
        {teams.map((team, i) => {
          const cats = breakdown[team.id] ?? {};
          const topCat = Object.entries(cats).sort((a, b) => b[1] - a[1])[0];

          return (
            <Link key={team.id} href={`/teams/${team.id}`}>
              <div
                className="rounded-xl border p-5 transition-all hover:brightness-110"
                style={{ backgroundColor: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.07)", borderLeftColor: team.color, borderLeftWidth: "3px" }}
              >
                <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                  {/* Rank + team name */}
                  <div className="flex items-center gap-3 sm:w-52 flex-shrink-0">
                    <span className="text-sm font-mono w-6 text-center" style={{ color: "#6b7280" }}>#{i + 1}</span>
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: team.color }} />
                    <div>
                      <p className="font-semibold text-sm">{team.short_name}</p>
                      <p className="text-xs truncate max-w-[160px]" style={{ color: "#6b7280" }}>{team.name}</p>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="flex-1">
                    <CostCapBar spent={team.total_spent} cap={team.base_cost_cap} color={team.color} />
                  </div>

                  {/* Numbers */}
                  <div className="flex items-center gap-6 sm:w-56 flex-shrink-0 text-right">
                    <div>
                      <p className="text-xs" style={{ color: "#6b7280" }}>Spending</p>
                      <p className="font-mono font-semibold text-sm">{formatUSD(team.total_spent, true)}</p>
                    </div>
                    <div>
                      <p className="text-xs" style={{ color: "#6b7280" }}>Remaining</p>
                      <p className="font-mono font-semibold text-sm">{formatUSD(team.remaining, true)}</p>
                    </div>
                    {topCat && (
                      <div>
                        <p className="text-xs" style={{ color: "#6b7280" }}>Top category</p>
                        <span
                          className="text-xs px-1.5 py-0.5 rounded"
                          style={{ backgroundColor: CATEGORY_COLOR[topCat[0]] + "25", color: CATEGORY_COLOR[topCat[0]] }}
                        >
                          {CATEGORY_LABEL[topCat[0]]}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
