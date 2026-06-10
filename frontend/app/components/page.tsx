export const dynamic = "force-dynamic";

import { api } from "@/lib/api";
import type { ComponentStatus, DriverComponentStatus } from "@/lib/types";

const COMP_LABEL: Record<string, string> = {
  ICE: "ICE",
  TC: "TC",
  MGU_K: "MGU-K",
  ES: "ES",
  CE: "CE",
  EXHAUST: "EXH",
};

const COMP_FULL: Record<string, string> = {
  ICE: "Internal Combustion Engine",
  TC: "Turbocharger",
  MGU_K: "Motor Generator Unit - Kinetic",
  ES: "Energy Store",
  CE: "Control Electronics",
  EXHAUST: "Exhaust",
};

const COMP_ORDER = ["ICE", "TC", "MGU_K", "ES", "CE", "EXHAUST"];

function statusColor(used: number, limit: number): { bg: string; text: string; border: string } {
  if (used > limit)        return { bg: "rgba(239,68,68,0.15)",  text: "#ef4444", border: "rgba(239,68,68,0.4)" };
  if (used === limit)      return { bg: "rgba(249,115,22,0.15)", text: "#f97316", border: "rgba(249,115,22,0.4)" };
  if (used === limit - 1)  return { bg: "rgba(234,179,8,0.12)",  text: "#eab308", border: "rgba(234,179,8,0.3)" };
  return                          { bg: "rgba(255,255,255,0.04)", text: "#64748b", border: "rgba(255,255,255,0.08)" };
}

function ComponentCell({ comp }: { comp: ComponentStatus }) {
  const { bg, text, border } = statusColor(comp.used, comp.limit);
  const dots = Array.from({ length: comp.limit }, (_, i) => i < comp.used);

  return (
    <div
      className="flex flex-col items-center justify-center gap-1 rounded-lg px-2 py-2 min-w-[52px]"
      style={{ backgroundColor: bg, border: `1px solid ${border}` }}
      title={`${COMP_FULL[comp.type]}: ${comp.used}/${comp.limit} used${comp.penalty ? ` (penalty +${comp.penalty_units})` : ""}`}
    >
      <span className="text-sm font-mono font-bold leading-none" style={{ color: text }}>
        {comp.used}<span className="text-xs font-normal opacity-60">/{comp.limit}</span>
      </span>
      <div className="flex gap-0.5">
        {dots.map((used, i) => (
          <div
            key={i}
            className="w-1.5 h-1.5 rounded-full"
            style={{
              backgroundColor: i >= comp.limit
                ? "#ef4444"
                : used
                  ? (comp.used > comp.limit ? "#ef4444" : comp.used === comp.limit ? "#f97316" : comp.used === comp.limit - 1 ? "#eab308" : "#475569")
                  : "rgba(255,255,255,0.1)",
            }}
          />
        ))}
      </div>
      {comp.penalty && (
        <span className="text-[9px] font-bold leading-none" style={{ color: "#ef4444" }}>
          PEN
        </span>
      )}
    </div>
  );
}

function groupByTeam(drivers: DriverComponentStatus[]) {
  const map = new Map<string, DriverComponentStatus[]>();
  for (const d of drivers) {
    if (!map.has(d.team_id)) map.set(d.team_id, []);
    map.get(d.team_id)!.push(d);
  }
  return map;
}

export default async function ComponentsPage() {
  const drivers = await api.componentUsage();
  const byTeam = groupByTeam(drivers);

  const totalPenalties = drivers.filter(d => d.components.some(c => c.penalty)).length;
  const atLimit = drivers.filter(d => d.components.some(c => !c.penalty && c.used === c.limit)).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Power Unit Component Allocation</h1>
        <p className="text-sm mt-1" style={{ color: "#6b7280" }}>
          2026 season PU component usage by driver · New regulations without MGU-H
        </p>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs">
        <span style={{ color: "#6b7280" }}>Legend</span>
        {[
          { bg: "rgba(255,255,255,0.04)", border: "rgba(255,255,255,0.08)", text: "#64748b", label: "OK" },
          { bg: "rgba(234,179,8,0.12)",  border: "rgba(234,179,8,0.3)",    text: "#eab308", label: "1 remaining" },
          { bg: "rgba(249,115,22,0.15)", border: "rgba(249,115,22,0.4)",   text: "#f97316", label: "At limit" },
          { bg: "rgba(239,68,68,0.15)",  border: "rgba(239,68,68,0.4)",    text: "#ef4444", label: "Penalty incurred" },
        ].map(({ bg, border, text, label }) => (
          <div key={label} className="flex items-center gap-1.5">
            <div className="w-8 h-5 rounded" style={{ backgroundColor: bg, border: `1px solid ${border}` }} />
            <span style={{ color: text }}>{label}</span>
          </div>
        ))}
        {totalPenalties > 0 && (
          <span className="ml-auto px-2 py-0.5 rounded text-xs font-semibold" style={{ backgroundColor: "rgba(239,68,68,0.15)", color: "#ef4444" }}>
            Drivers with penalty: {totalPenalties}
          </span>
        )}
        {atLimit > 0 && (
          <span className="px-2 py-0.5 rounded text-xs font-semibold" style={{ backgroundColor: "rgba(249,115,22,0.15)", color: "#f97316" }}>
            At limit: {atLimit}
          </span>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse min-w-[700px]">
          <thead>
            <tr style={{ borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
              <th className="text-left py-3 pr-4 font-medium" style={{ color: "#6b7280", width: "220px" }}>Driver</th>
              {COMP_ORDER.map(c => (
                <th key={c} className="text-center py-3 px-1 font-medium" style={{ color: "#6b7280" }} title={COMP_FULL[c]}>
                  <div>{COMP_LABEL[c]}</div>
                  <div className="text-[10px] font-normal opacity-60">{COMP_FULL[c].split(" ").slice(-1)}</div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from(byTeam.entries()).map(([teamId, teamDrivers]) => {
              const { team_short_name, team_color } = teamDrivers[0];
              return [
                /* Team header row */
                <tr key={`team-${teamId}`}>
                  <td
                    colSpan={COMP_ORDER.length + 1}
                    className="py-1.5 px-3 text-xs font-semibold tracking-wide uppercase"
                    style={{
                      color: team_color,
                      backgroundColor: `${team_color}12`,
                      borderLeft: `3px solid ${team_color}`,
                    }}
                  >
                    {team_short_name}
                  </td>
                </tr>,
                /* Driver rows */
                ...teamDrivers.map(driver => {
                  const compMap = Object.fromEntries(driver.components.map(c => [c.type, c]));
                  const hasPenalty = driver.components.some(c => c.penalty);
                  return (
                    <tr
                      key={driver.driver_id}
                      style={{ borderBottom: "1px solid rgba(255,255,255,0.04)" }}
                      className="hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="py-2.5 pr-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs w-6 text-right" style={{ color: "#475569" }}>
                            {driver.driver_number}
                          </span>
                          <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ backgroundColor: team_color }} />
                          <span className="font-medium text-sm">{driver.driver_name}</span>
                          {hasPenalty && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded font-bold" style={{ backgroundColor: "rgba(239,68,68,0.2)", color: "#ef4444" }}>
                              PEN
                            </span>
                          )}
                        </div>
                      </td>
                      {COMP_ORDER.map(c => (
                        <td key={c} className="py-2 px-1 text-center">
                          {compMap[c] ? <ComponentCell comp={compMap[c]} /> : <span style={{ color: "#334155" }}>—</span>}
                        </td>
                      ))}
                    </tr>
                  );
                }),
              ];
            })}
          </tbody>
        </table>
      </div>

      {/* Footer notes */}
      <div className="text-xs space-y-1" style={{ color: "#475569" }}>
        <p>* 2026 F1 Technical Regulations: 4 allowed each for ICE, TC, MGU-K, ES, CE; 8 for Exhaust</p>
        <p>* Each component over the limit incurs a 5-grid penalty; 3+ over limit = pit lane start</p>
        <p>* MGU-H excluded from 2026 new PU regulations</p>
      </div>
    </div>
  );
}
