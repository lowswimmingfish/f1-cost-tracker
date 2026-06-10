import Link from "next/link";
import type { TeamSummary } from "@/lib/types";
import { formatUSD } from "@/lib/utils";
import { CostCapBar } from "./CostCapBar";

interface Props {
  team: TeamSummary;
  rank: number;
}

export function TeamCard({ team, rank }: Props) {
  return (
    <Link href={`/teams/${team.id}`}>
      <div
        className="rounded-xl p-4 border transition-all hover:scale-[1.01] hover:brightness-110 cursor-pointer"
        style={{
          backgroundColor: "rgba(255,255,255,0.03)",
          borderColor: "rgba(255,255,255,0.07)",
          borderLeftColor: team.color,
          borderLeftWidth: "3px",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono w-5 text-center" style={{ color: "#6b7280" }}>
              {rank}
            </span>
            <div
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ backgroundColor: team.color }}
            />
            <span className="font-semibold text-sm">{team.short_name}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.05)", color: "#9ca3af" }}>
              {formatUSD(team.cap_spent, true)} spent
            </span>
            {team.total_spent > team.cap_spent && (
              <span className="text-xs px-1.5 py-0.5 rounded-full" style={{ backgroundColor: "rgba(16,185,129,0.1)", color: "#10b981" }}>
                +{formatUSD(team.total_spent - team.cap_spent, true)} excl.
              </span>
            )}
          </div>
        </div>

        {/* Progress bar (based on cap_spent) */}
        <CostCapBar spent={team.cap_spent} cap={team.base_cost_cap} color={team.color} />

        {/* Cap info */}
        <div className="mt-2 text-xs" style={{ color: "#6b7280" }}>
          Cap {formatUSD(team.base_cost_cap, true)}
        </div>
      </div>
    </Link>
  );
}
