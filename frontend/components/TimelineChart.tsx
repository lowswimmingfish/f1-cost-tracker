"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
} from "recharts";
import type { TimelineEntry, TeamSummary } from "@/lib/types";
import { formatUSD } from "@/lib/utils";

interface Props {
  data: TimelineEntry[];
  teams: TeamSummary[];
}

export function TimelineChart({ data, teams }: Props) {
  const allRaces = [...new Map(data.map((d) => [d.race_id, { race_id: d.race_id, race_name: d.race_name, round: d.round, date: d.date }])).values()]
    .sort((a, b) => a.round - b.round);

  const today = new Date();
  const racesWithData = allRaces.filter((r) => {
    const raceDate = new Date(r.date);
    const hasSpending = data.some((d) => d.race_id === r.race_id && d.spent_race > 0);
    return raceDate <= today || hasSpending;
  });

  const futureRaces = allRaces.filter((r) => !racesWithData.some((w) => w.race_id === r.race_id));

  const teamColorMap = Object.fromEntries(teams.map((t) => [t.id, t.color]));

  // Last cumulative spend per team (forecast start point)
  const lastCumul: Record<string, number> = {};
  if (racesWithData.length > 0) {
    const lastRaceId = racesWithData[racesWithData.length - 1].race_id;
    data.filter((d) => d.race_id === lastRaceId).forEach((d) => {
      lastCumul[d.team_id] = d.spent_cumul;
    });
  }

  // Average spend per race (by team)
  const racesDone = racesWithData.length;
  const avgPerRace: Record<string, number> = {};
  teams.forEach((t) => {
    avgPerRace[t.id] = racesDone > 0 ? (lastCumul[t.id] ?? 0) / racesDone : 0;
  });

  // Actual data → chartData
  const chartData: Record<string, string | number>[] = racesWithData.map(({ race_id, race_name }) => {
    const row: Record<string, string | number> = {
      name: race_name.replace(" Grand Prix", "").replace(" GP", ""),
    };
    data.filter((d) => d.race_id === race_id).forEach((d) => {
      row[d.team_id] = d.spent_cumul;
    });
    return row;
  });

  // Add forecast connection point at last actual race, then add future race rows
  if (racesWithData.length > 0 && futureRaces.length > 0) {
    teams.forEach((t) => {
      chartData[chartData.length - 1][`${t.id}_proj`] = lastCumul[t.id] ?? 0;
    });
    futureRaces.forEach((race, i) => {
      const row: Record<string, string | number> = {
        name: race.race_name.replace(" Grand Prix", "").replace(" GP", ""),
      };
      teams.forEach((t) => {
        row[`${t.id}_proj`] = (lastCumul[t.id] ?? 0) + avgPerRace[t.id] * (i + 1);
      });
      chartData.push(row);
    });
  }

  const costCap = teams[0]?.base_cost_cap;

  return (
    <ResponsiveContainer width="100%" height={420}>
      <LineChart data={chartData} margin={{ top: 8, right: 16, left: 16, bottom: 8 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
        <XAxis
          dataKey="name"
          tick={{ fill: "#6b7280", fontSize: 11 }}
          axisLine={{ stroke: "rgba(255,255,255,0.1)" }}
          tickLine={false}
        />
        <YAxis
          tickFormatter={(v: number) => formatUSD(v, true)}
          tick={{ fill: "#6b7280", fontSize: 11 }}
          axisLine={false}
          tickLine={false}
          width={55}
        />
        {costCap && (
          <ReferenceLine
            y={costCap}
            stroke="rgba(239,68,68,0.5)"
            strokeDasharray="6 3"
            label={{ value: "Cost cap", position: "insideTopRight", fill: "#ef4444", fontSize: 10 }}
          />
        )}
        <Tooltip
          content={({ active, payload, label }) => {
            if (!active || !payload?.length) return null;

            // Show actual values if available, otherwise show forecast only
            const actual = payload.filter((e) => !String(e.dataKey).endsWith("_proj") && Number(e.value) > 0);
            const proj   = payload.filter((e) => String(e.dataKey).endsWith("_proj"));
            const isProjected = actual.length === 0 && proj.length > 0;
            const entries = isProjected ? proj : actual;
            const sorted  = [...entries].sort((a, b) => Number(b.value) - Number(a.value));

            return (
              <div style={{
                backgroundColor: "#12121a",
                border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: "8px",
                color: "#f1f5f9",
                fontSize: 12,
                padding: "8px 12px",
              }}>
                <p style={{ margin: "0 0 4px", color: "#9ca3af" }}>
                  {label}{isProjected && <span style={{ color: "#6b7280", marginLeft: 6 }}>(forecast)</span>}
                </p>
                {sorted.map((entry) => {
                  const tid  = String(entry.dataKey).replace("_proj", "");
                  const team = teams.find((t) => t.id === tid);
                  return (
                    <div key={String(entry.dataKey)} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}>
                      <span style={{ width: 10, height: 10, borderRadius: "50%", backgroundColor: String(entry.color), flexShrink: 0, opacity: isProjected ? 0.6 : 1 }} />
                      <span style={{ flex: 1, color: "#d1d5db" }}>{team?.short_name ?? tid}</span>
                      <span style={{ marginLeft: 12, fontVariantNumeric: "tabular-nums" }}>{formatUSD(Number(entry.value))}</span>
                    </div>
                  );
                })}
              </div>
            );
          }}
        />
        <Legend
          formatter={(value: string) => {
            if (value.endsWith("_proj")) return null;
            const team = teams.find((t) => t.id === value);
            return <span style={{ color: "#9ca3af", fontSize: 12 }}>{team?.short_name ?? value}</span>;
          }}
        />

        {/* Actual spending — solid */}
        {teams.map((team) => (
          <Line
            key={team.id}
            type="monotone"
            dataKey={team.id}
            stroke={teamColorMap[team.id]}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
            connectNulls={false}
          />
        ))}

        {/* Forecast — dashed */}
        {futureRaces.length > 0 && teams.map((team) => (
          <Line
            key={`${team.id}_proj`}
            type="monotone"
            dataKey={`${team.id}_proj`}
            stroke={teamColorMap[team.id]}
            strokeWidth={1.5}
            strokeDasharray="5 5"
            dot={false}
            activeDot={false}
            opacity={0.45}
            legendType="none"
            connectNulls={false}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
