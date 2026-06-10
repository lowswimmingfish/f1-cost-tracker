import type { Expense } from "@/lib/types";
import { formatUSD, CATEGORY_LABEL, CATEGORY_COLOR, SOURCE_LABEL, SOURCE_COLOR } from "@/lib/utils";

interface Props {
  expenses: Expense[];
  showTeam?: boolean;
  showRace?: boolean;
  teams?: Record<string, string>; // id → short_name
  races?: Record<string, string>; // id → name
}

export function ExpenseTable({ expenses, showTeam = false, showRace = true, teams = {}, races = {} }: Props) {
  if (expenses.length === 0) {
    return <p className="text-center py-8 text-sm" style={{ color: "#6b7280" }}>No expense data available.</p>;
  }

  const sorted = [...expenses].sort((a, b) => {
    const raceCompare = a.race_id.localeCompare(b.race_id);
    return raceCompare !== 0 ? raceCompare : b.amount - a.amount;
  });

  return (
    <div className="overflow-x-auto rounded-xl border" style={{ borderColor: "rgba(255,255,255,0.07)" }}>
      <table className="w-full text-sm">
        <thead>
          <tr style={{ backgroundColor: "rgba(255,255,255,0.03)", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
            {showRace && <th className="text-left px-4 py-3 font-medium text-xs uppercase tracking-wider" style={{ color: "#6b7280" }}>Race</th>}
            {showTeam && <th className="text-left px-4 py-3 font-medium text-xs uppercase tracking-wider" style={{ color: "#6b7280" }}>Team</th>}
            <th className="text-left px-4 py-3 font-medium text-xs uppercase tracking-wider" style={{ color: "#6b7280" }}>Category</th>
            <th className="text-left px-4 py-3 font-medium text-xs uppercase tracking-wider" style={{ color: "#6b7280" }}>Description</th>
            <th className="text-right px-4 py-3 font-medium text-xs uppercase tracking-wider" style={{ color: "#6b7280" }}>Amount</th>
            <th className="text-center px-4 py-3 font-medium text-xs uppercase tracking-wider" style={{ color: "#6b7280" }}>Source</th>
          </tr>
        </thead>
        <tbody>
          {sorted.map((e, i) => (
            <tr
              key={e.id}
              style={{
                borderBottom: i < sorted.length - 1 ? "1px solid rgba(255,255,255,0.04)" : undefined,
                backgroundColor: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.015)",
              }}
            >
              {showRace && (
                <td className="px-4 py-3 text-xs font-mono" style={{ color: "#9ca3af" }}>
                  {races[e.race_id] ?? e.race_id}
                </td>
              )}
              {showTeam && (
                <td className="px-4 py-3 text-xs" style={{ color: "#d1d5db" }}>
                  {teams[e.team_id] ?? e.team_id}
                </td>
              )}
              <td className="px-4 py-3">
                <div className="flex items-center gap-1 flex-wrap">
                  <span
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs"
                    style={{
                      backgroundColor: CATEGORY_COLOR[e.category] + "25",
                      color: CATEGORY_COLOR[e.category],
                    }}
                  >
                    {CATEGORY_LABEL[e.category] ?? e.category}
                  </span>
                  {e.excluded_from_cap && (
                    <span className="text-xs px-1.5 py-0.5 rounded-full" style={{ backgroundColor: "rgba(16,185,129,0.1)", color: "#10b981" }}>
                      excl. cap
                    </span>
                  )}
                </div>
              </td>
              <td className="px-4 py-3 text-xs max-w-xs" style={{ color: "#d1d5db" }}>
                <span className="line-clamp-2">{e.description}</span>
              </td>
              <td className="px-4 py-3 text-right font-mono font-semibold text-sm">
                {formatUSD(e.amount)}
              </td>
              <td className="px-4 py-3 text-center">
                <span className={`px-2 py-0.5 rounded-full text-xs ${SOURCE_COLOR[e.source]}`}>
                  {SOURCE_LABEL[e.source]}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
