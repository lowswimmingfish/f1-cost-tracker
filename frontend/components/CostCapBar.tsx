import { formatUSD } from "@/lib/utils";

interface Props {
  spent: number;
  cap: number;
  color: string;
  showLabels?: boolean;
}

export function CostCapBar({ spent, cap, color, showLabels = true }: Props) {
  const pct = Math.min((spent / cap) * 100, 100);
  const danger = pct > 80;
  const warning = pct > 60;

  const barColor = danger ? "#ef4444" : warning ? "#f97316" : color;

  return (
    <div className="w-full space-y-1">
      {showLabels && (
        <div className="flex justify-between text-xs" style={{ color: "#9ca3af" }}>
          <span>Spent {formatUSD(spent, true)}</span>
          <span className={danger ? "text-red-400" : warning ? "text-orange-400" : ""}>
            {pct.toFixed(1)}%
          </span>
        </div>
      )}
      <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: "rgba(255,255,255,0.07)" }}>
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: barColor }}
        />
      </div>
      {showLabels && (
        <div className="text-right text-xs" style={{ color: "#6b7280" }}>
          Remaining {formatUSD(cap - spent, true)}
        </div>
      )}
    </div>
  );
}
