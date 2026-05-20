"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { TimelineEntry, TeamSummary } from "@/lib/types";
import { formatUSD } from "@/lib/utils";

interface Props {
  data: TimelineEntry[];
  teams: TeamSummary[];
}

export function TimelineChart({ data, teams }: Props) {
  // recharts용으로 데이터 피벗: race별로 팀 누적 지출을 하나의 row로
  const allRaces = [...new Map(data.map((d) => [d.race_id, { race_id: d.race_id, race_name: d.race_name, round: d.round, date: d.date }])).values()]
    .sort((a, b) => a.round - b.round);

  // 지출 데이터가 있는 레이스만 표시 (미래 레이스 제외)
  const today = new Date();
  const racesWithData = allRaces.filter((r) => {
    const raceDate = new Date(r.date);
    const hasSpending = data.some((d) => d.race_id === r.race_id && d.spent_race > 0);
    return raceDate <= today || hasSpending;
  });

  const chartData = racesWithData.map(({ race_id, race_name }) => {
    const row: Record<string, string | number> = {
      name: race_name.replace(" Grand Prix", "").replace(" GP", ""),
    };
    data.filter((d) => d.race_id === race_id).forEach((d) => {
      row[d.team_id] = d.spent_cumul;
    });
    return row;
  });

  const teamColorMap = Object.fromEntries(teams.map((t) => [t.id, t.color]));

  return (
    <ResponsiveContainer width="100%" height={400}>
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
        <Tooltip
          contentStyle={{
            backgroundColor: "#12121a",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "8px",
            color: "#f1f5f9",
            fontSize: 12,
          }}
          formatter={(value, name) => {
            const team = teams.find((t) => t.id === String(name));
            return [formatUSD(Number(value)), team?.short_name ?? String(name)];
          }}
        />
        <Legend
          formatter={(value: string) => {
            const team = teams.find((t) => t.id === value);
            return <span style={{ color: "#9ca3af", fontSize: 12 }}>{team?.short_name ?? value}</span>;
          }}
        />
        {teams.map((team) => (
          <Line
            key={team.id}
            type="monotone"
            dataKey={team.id}
            stroke={teamColorMap[team.id]}
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
