"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { formatUSD, CATEGORY_LABEL } from "@/lib/utils";
import type { RollingForecastEntry, TeamSummary, ExpenseCategory } from "@/lib/types";

const CATEGORIES: ExpenseCategory[] = ["crash_damage", "power_unit", "aero_development", "race_operations", "logistics", "personnel"];

const PRESETS = [
  { label: "Major crash", icon: "💥", category: "crash_damage"    as ExpenseCategory, amount: 1800000, desc: "High-speed barrier impact — total chassis loss, emergency repair" },
  { label: "Power unit swap", icon: "⚙️", category: "power_unit"     as ExpenseCategory, amount: 1500000, desc: "PU grid penalty — new engine deployed" },
  { label: "Aero package", icon: "🔬", category: "aero_development" as ExpenseCategory, amount: 3000000, desc: "Major upgrade package (wind tunnel + CFD)" },
  { label: "Logistics delay", icon: "🚛", category: "logistics"        as ExpenseCategory, amount: 800000,  desc: "Emergency air freight surcharge" },
];

interface ScenarioItem {
  id: number;
  category: ExpenseCategory;
  amount: number;
  desc: string;
  races: number;
}

function PaceBar({ ratio, status }: { ratio: number; status: RollingForecastEntry["status"] }) {
  const color = status === "OVER_PACE" ? "#ef4444" : status === "UNDER_PACE" ? "#60a5fa" : "#4ade80";
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 rounded-full flex-1 overflow-hidden" style={{ backgroundColor: "rgba(255,255,255,0.07)" }}>
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${Math.min(ratio * 100, 100)}%`, backgroundColor: color }} />
      </div>
      <span className="text-xs font-mono w-10 text-right" style={{ color: "#9ca3af" }}>{(ratio * 100).toFixed(0)}%</span>
    </div>
  );
}

function CapBar({ spent, cap, projected, color }: { spent: number; cap: number; projected: number; color: string }) {
  const spentPct     = Math.min(spent / cap * 100, 100);
  const projectedPct = Math.min(projected / cap * 100, 100);
  const addedPct     = Math.max(0, projectedPct - spentPct);
  const overCap      = projected > cap;
  return (
    <div>
      <div className="h-3 rounded-full overflow-hidden relative" style={{ backgroundColor: "rgba(255,255,255,0.07)" }}>
        <div className="h-full rounded-l-full absolute left-0 transition-all duration-500" style={{ width: `${spentPct}%`, backgroundColor: color }} />
        <div className="h-full absolute transition-all duration-500" style={{ left: `${spentPct}%`, width: `${addedPct}%`, backgroundColor: overCap ? "#ef4444" : "#f97316", opacity: 0.7 }} />
      </div>
      <div className="flex justify-between text-xs mt-1" style={{ color: "#6b7280" }}>
        <span>Current {spentPct.toFixed(1)}%</span>
        <span style={{ color: overCap ? "#ef4444" : "#9ca3af" }}>
          Forecast {projectedPct.toFixed(1)}% {overCap && "⚠ CAP EXCEEDED"}
        </span>
      </div>
    </div>
  );
}

export default function SimulatorPage() {
  const [teams,    setTeams]    = useState<TeamSummary[]>([]);
  const [forecast, setForecast] = useState<RollingForecastEntry[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [scenarios,  setScenarios]  = useState<ScenarioItem[]>([]);
  const [form, setForm] = useState({ category: "crash_damage" as ExpenseCategory, amount: "", desc: "", races: "1" });
  const [nextId, setNextId] = useState(1);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.teams(), api.forecast()]).then(([t, f]) => {
      setTeams(t);
      setForecast(f);
      if (t.length > 0) setSelectedId(t[0].id);
      setLoading(false);
    });
  }, []);

  const team    = teams.find(t => t.id === selectedId);
  const fc      = forecast.find(f => f.team_id === selectedId);
  if (!team || !fc) {
    return <div className="flex items-center justify-center py-32 text-sm" style={{ color: "#6b7280" }}>{loading ? "Loading..." : "No data"}</div>;
  }

  const scenarioTotal   = scenarios.reduce((s, sc) => s + sc.amount * sc.races, 0);
  const projectedBase   = fc.projected_season_total;
  const projectedWith   = projectedBase + scenarioTotal;
  const headroomBase    = fc.cap - projectedBase;
  const headroomWith    = fc.cap - projectedWith;
  const overCapBase     = projectedBase > fc.cap;
  const overCapWith     = projectedWith > fc.cap;

  // Recalculate pace ratio after adding scenarios
  const newAvgPerRace   = fc.races_done > 0 ? (fc.cap_spent + scenarioTotal) / fc.races_done : 0;
  const newPaceRatio    = fc.allowed_per_race > 0 ? newAvgPerRace / fc.allowed_per_race : 0;
  const newStatus: RollingForecastEntry["status"] = newPaceRatio > 1.05 ? "OVER_PACE" : newPaceRatio < 0.95 ? "UNDER_PACE" : "ON_PACE";

  function addPreset(preset: typeof PRESETS[0]) {
    setScenarios(s => [...s, { id: nextId, category: preset.category, amount: preset.amount, desc: preset.desc, races: 1 }]);
    setNextId(n => n + 1);
  }

  function addCustom() {
    const amt = parseFloat(form.amount);
    if (!amt || amt <= 0) return;
    setScenarios(s => [...s, { id: nextId, category: form.category, amount: amt, desc: form.desc || CATEGORY_LABEL[form.category], races: parseInt(form.races) || 1 }]);
    setNextId(n => n + 1);
    setForm(f => ({ ...f, amount: "", desc: "" }));
  }

  function removeScenario(id: number) {
    setScenarios(s => s.filter(sc => sc.id !== id));
  }

  const statusCfg = {
    OVER_PACE:  { label: "Over pace",  color: "#ef4444" },
    ON_PACE:    { label: "On pace",    color: "#4ade80" },
    UNDER_PACE: { label: "Under pace", color: "#60a5fa" },
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Scenario Simulator</h1>
        <p className="text-sm mt-1" style={{ color: "#6b7280" }}>
          Add hypothetical spending scenarios and instantly see the impact on the season-end cost cap
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* ── Left: Input panel ── */}
        <div className="space-y-5">
          {/* Team selection */}
          <div className="rounded-xl border p-5 space-y-3" style={{ backgroundColor: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.07)" }}>
            <p className="text-sm font-semibold">Select team</p>
            <div className="grid grid-cols-3 gap-2">
              {teams.map(t => (
                <button
                  key={t.id}
                  onClick={() => { setSelectedId(t.id); setScenarios([]); }}
                  className="px-2 py-2 rounded-lg text-xs font-medium transition-all"
                  style={{
                    borderWidth: 1,
                    borderStyle: "solid",
                    borderColor: selectedId === t.id ? t.color : "rgba(255,255,255,0.08)",
                    backgroundColor: selectedId === t.id ? `${t.color}18` : "transparent",
                    color: selectedId === t.id ? "#f1f5f9" : "#9ca3af",
                  }}
                >
                  <div className="flex items-center gap-1.5 justify-center">
                    <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: t.color }} />
                    {t.short_name}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Preset scenarios */}
          <div className="rounded-xl border p-5 space-y-3" style={{ backgroundColor: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.07)" }}>
            <p className="text-sm font-semibold">Preset scenarios</p>
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map(p => (
                <button
                  key={p.label}
                  onClick={() => addPreset(p)}
                  className="text-left px-3 py-2.5 rounded-lg border text-xs transition-all hover:brightness-110"
                  style={{ borderColor: "rgba(255,255,255,0.08)", backgroundColor: "rgba(255,255,255,0.03)" }}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <span>{p.icon}</span>
                    <span className="font-medium" style={{ color: "#f1f5f9" }}>{p.label}</span>
                  </div>
                  <div style={{ color: "#6b7280" }}>{formatUSD(p.amount, true)}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Custom input */}
          <div className="rounded-xl border p-5 space-y-3" style={{ backgroundColor: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.07)" }}>
            <p className="text-sm font-semibold">Custom scenario</p>
            <div className="space-y-2">
              <select
                value={form.category}
                onChange={e => setForm(f => ({ ...f, category: e.target.value as ExpenseCategory }))}
                className="w-full px-3 py-2 rounded-lg text-sm"
                style={{ backgroundColor: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#f1f5f9" }}
              >
                {CATEGORIES.map(c => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  placeholder="Amount (USD)"
                  value={form.amount}
                  onChange={e => setForm(f => ({ ...f, amount: e.target.value }))}
                  className="px-3 py-2 rounded-lg text-sm"
                  style={{ backgroundColor: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#f1f5f9" }}
                />
                <select
                  value={form.races}
                  onChange={e => setForm(f => ({ ...f, races: e.target.value }))}
                  className="px-3 py-2 rounded-lg text-sm"
                  style={{ backgroundColor: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#f1f5f9" }}
                >
                  {Array.from({ length: fc.races_remaining }, (_, i) => i + 1).map(n => (
                    <option key={n} value={n}>{n} race{n > 1 ? "s" : ""}</option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                placeholder="Description (optional)"
                value={form.desc}
                onChange={e => setForm(f => ({ ...f, desc: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg text-sm"
                style={{ backgroundColor: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", color: "#f1f5f9" }}
              />
              <button
                onClick={addCustom}
                className="w-full py-2 rounded-lg text-sm font-medium transition-all hover:brightness-110"
                style={{ backgroundColor: "rgba(239,68,68,0.15)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.3)" }}
              >
                Add scenario
              </button>
            </div>
          </div>

          {/* Added scenarios list */}
          {scenarios.length > 0 && (
            <div className="rounded-xl border p-4 space-y-2" style={{ backgroundColor: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.07)" }}>
              <p className="text-sm font-semibold mb-3">Added scenarios ({scenarios.length})</p>
              {scenarios.map(sc => (
                <div key={sc.id} className="flex items-center justify-between text-xs py-1.5 border-b" style={{ borderColor: "rgba(255,255,255,0.05)" }}>
                  <div>
                    <span style={{ color: "#9ca3af" }}>{CATEGORY_LABEL[sc.category]}</span>
                    {sc.races > 1 && <span style={{ color: "#6b7280" }}> × {sc.races} races</span>}
                    <div style={{ color: "#6b7280" }}>{sc.desc}</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-semibold" style={{ color: "#ef4444" }}>+{formatUSD(sc.amount * sc.races, true)}</span>
                    <button onClick={() => removeScenario(sc.id)} style={{ color: "#6b7280" }} className="hover:text-white">✕</button>
                  </div>
                </div>
              ))}
              <div className="flex justify-between text-sm font-semibold pt-1">
                <span style={{ color: "#9ca3af" }}>Scenario total</span>
                <span style={{ color: "#ef4444" }}>+{formatUSD(scenarioTotal, true)}</span>
              </div>
            </div>
          )}
        </div>

        {/* ── Right: Results panel ── */}
        <div className="space-y-4">
          {/* Team summary */}
          <div className="rounded-xl border p-5" style={{ backgroundColor: "rgba(255,255,255,0.02)", borderColor: team.color + "40" }}>
            <div className="flex items-center gap-2 mb-4">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: team.color }} />
              <span className="font-semibold">{team.name}</span>
            </div>
            <CapBar spent={fc.cap_spent} cap={fc.cap} projected={projectedWith} color={team.color} />
          </div>

          {/* Before / After comparison */}
          <div className="grid grid-cols-2 gap-3">
            {/* Before */}
            <div className="rounded-xl border p-4" style={{ backgroundColor: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.07)" }}>
              <p className="text-xs mb-3 font-medium uppercase tracking-wider" style={{ color: "#6b7280" }}>Before scenario</p>
              <div className="space-y-2.5">
                <div>
                  <p className="text-xs" style={{ color: "#6b7280" }}>Current spending</p>
                  <p className="font-mono font-semibold">{formatUSD(fc.cap_spent, true)}</p>
                </div>
                <div>
                  <p className="text-xs" style={{ color: "#6b7280" }}>Season-end forecast</p>
                  <p className="font-mono font-semibold" style={{ color: overCapBase ? "#ef4444" : "#f1f5f9" }}>{formatUSD(projectedBase, true)}</p>
                </div>
                <div>
                  <p className="text-xs" style={{ color: "#6b7280" }}>Remaining headroom</p>
                  <p className="font-mono font-semibold" style={{ color: headroomBase < 0 ? "#ef4444" : "#4ade80" }}>{formatUSD(headroomBase, true)}</p>
                </div>
                <div>
                  <p className="text-xs mb-1" style={{ color: "#6b7280" }}>Pace</p>
                  <PaceBar ratio={fc.pace_ratio} status={fc.status} />
                  <p className="text-xs mt-1" style={{ color: statusCfg[fc.status].color }}>{statusCfg[fc.status].label}</p>
                </div>
              </div>
            </div>

            {/* After */}
            <div className="rounded-xl border p-4" style={{
              backgroundColor: scenarios.length > 0 ? "rgba(239,68,68,0.04)" : "rgba(255,255,255,0.02)",
              borderColor: scenarios.length > 0 ? "rgba(239,68,68,0.2)" : "rgba(255,255,255,0.07)",
            }}>
              <p className="text-xs mb-3 font-medium uppercase tracking-wider" style={{ color: scenarios.length > 0 ? "#ef4444" : "#6b7280" }}>
                After scenario {scenarios.length > 0 && `(+${scenarios.length})`}
              </p>
              <div className="space-y-2.5">
                <div>
                  <p className="text-xs" style={{ color: "#6b7280" }}>Added by scenarios</p>
                  <p className="font-mono font-semibold" style={{ color: scenarioTotal > 0 ? "#ef4444" : "#6b7280" }}>
                    {scenarioTotal > 0 ? `+${formatUSD(scenarioTotal, true)}` : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs" style={{ color: "#6b7280" }}>Season-end forecast</p>
                  <p className="font-mono font-semibold" style={{ color: overCapWith ? "#ef4444" : "#f1f5f9" }}>{formatUSD(projectedWith, true)}</p>
                </div>
                <div>
                  <p className="text-xs" style={{ color: "#6b7280" }}>Remaining headroom</p>
                  <p className="font-mono font-semibold" style={{ color: headroomWith < 0 ? "#ef4444" : "#4ade80" }}>{formatUSD(headroomWith, true)}</p>
                </div>
                <div>
                  <p className="text-xs mb-1" style={{ color: "#6b7280" }}>New pace</p>
                  <PaceBar ratio={newPaceRatio} status={newStatus} />
                  <p className="text-xs mt-1" style={{ color: statusCfg[newStatus].color }}>{statusCfg[newStatus].label}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Warning / safe message */}
          {overCapWith && (
            <div className="rounded-xl border p-4" style={{ backgroundColor: "rgba(239,68,68,0.06)", borderColor: "rgba(239,68,68,0.25)" }}>
              <p className="text-sm font-semibold" style={{ color: "#ef4444" }}>⚠ Cost cap breach warning</p>
              <p className="text-xs mt-1" style={{ color: "#9ca3af" }}>
                Applying this scenario would exceed the cost cap by{" "}
                <span style={{ color: "#ef4444" }}>{formatUSD(projectedWith - fc.cap, true)}</span>.
                Violations of FIA Financial Regulations may result in team sanctions (fines, points deductions).
              </p>
            </div>
          )}
          {!overCapWith && scenarios.length > 0 && (
            <div className="rounded-xl border p-4" style={{ backgroundColor: "rgba(34,197,94,0.05)", borderColor: "rgba(34,197,94,0.15)" }}>
              <p className="text-sm font-semibold" style={{ color: "#4ade80" }}>Within cost cap</p>
              <p className="text-xs mt-1" style={{ color: "#9ca3af" }}>
                Even after applying the scenarios, there is{" "}
                <span style={{ color: "#4ade80" }}>{formatUSD(headroomWith, true)}</span> of headroom remaining.
              </p>
            </div>
          )}

          {/* Key metrics */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Races completed", value: `R${fc.races_done}/${fc.total_races}` },
              { label: "Races remaining", value: `${fc.races_remaining} races` },
              { label: "Allowed pace", value: formatUSD(fc.allowed_per_race, true) + "/race" },
            ].map(m => (
              <div key={m.label} className="rounded-xl border p-3 text-center" style={{ backgroundColor: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.07)" }}>
                <p className="text-xs mb-1" style={{ color: "#6b7280" }}>{m.label}</p>
                <p className="text-sm font-semibold font-mono">{m.value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
