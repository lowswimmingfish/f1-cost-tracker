export const dynamic = "force-dynamic";

import Link from "next/link";
import { api } from "@/lib/api";
import { formatUSD, countryFlag } from "@/lib/utils";

export default async function RacesPage() {
  const [races, expenses, teams] = await Promise.all([
    api.races(),
    api.expenses(),
    api.teams(),
  ]);

  const today = new Date();

  // 레이스별 총 지출
  const raceTotals: Record<string, number> = {};
  for (const e of expenses) {
    raceTotals[e.race_id] = (raceTotals[e.race_id] ?? 0) + e.amount;
  }

  // 레이스별 최대 지출 팀
  const raceTopTeam: Record<string, { name: string; color: string; amount: number }> = {};
  const teamMap = Object.fromEntries(teams.map((t) => [t.id, t]));
  for (const e of expenses) {
    const prev = raceTopTeam[e.race_id];
    if (!prev || e.amount > prev.amount) {
      const t = teamMap[e.team_id];
      if (t) raceTopTeam[e.race_id] = { name: t.short_name, color: t.color, amount: e.amount };
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">2026 레이스 캘린더</h1>
      <p className="text-sm" style={{ color: "#6b7280" }}>총 {races.length}라운드 · 스프린트 {races.filter((r) => r.has_sprint).length}개</p>

      <div className="space-y-2">
        {races.map((race) => {
          const raceDate = new Date(race.date);
          const isDone = raceDate < today;
          const isNext = !isDone && races.filter((r) => new Date(r.date) < today).length === races.indexOf(race) - 1;
          const total = raceTotals[race.id] ?? 0;
          const topTeam = raceTopTeam[race.id];

          return (
            <Link key={race.id} href={`/races/${race.id}`}>
              <div
                className="flex items-center gap-4 rounded-xl border px-5 py-4 transition-all hover:brightness-110"
                style={{
                  backgroundColor: isDone ? "rgba(255,255,255,0.03)" : "rgba(255,255,255,0.015)",
                  borderColor: isDone ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.04)",
                  opacity: isDone ? 1 : 0.7,
                }}
              >
                {/* 라운드 번호 */}
                <span className="font-mono text-xs w-8 text-center flex-shrink-0" style={{ color: "#6b7280" }}>
                  R{race.round.toString().padStart(2, "0")}
                </span>

                {/* 국기 */}
                <span className="text-xl flex-shrink-0">{countryFlag(race.country)}</span>

                {/* 레이스명 */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-semibold text-sm truncate">{race.name}</p>
                    {race.has_sprint && (
                      <span className="text-xs px-1.5 py-0.5 rounded flex-shrink-0" style={{ backgroundColor: "rgba(251,191,36,0.15)", color: "#fbbf24" }}>
                        S
                      </span>
                    )}
                  </div>
                  <p className="text-xs truncate" style={{ color: "#6b7280" }}>{race.circuit}</p>
                </div>

                {/* 날짜 */}
                <div className="text-right flex-shrink-0">
                  <p className="text-xs" style={{ color: "#9ca3af" }}>
                    {new Date(race.date).toLocaleDateString("ko-KR", { month: "short", day: "numeric" })}
                  </p>
                  {isDone && total > 0 && (
                    <p className="font-mono text-xs font-semibold mt-0.5">{formatUSD(total, true)}</p>
                  )}
                </div>

                {/* 최대 지출 팀 (완료된 레이스만) */}
                {isDone && topTeam && (
                  <div className="flex items-center gap-1.5 flex-shrink-0 w-20 justify-end">
                    <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: topTeam.color }} />
                    <span className="text-xs" style={{ color: "#9ca3af" }}>{topTeam.name}</span>
                  </div>
                )}

                {/* 상태 뱃지 */}
                <div className="flex-shrink-0">
                  {isDone ? (
                    <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: "rgba(34,197,94,0.1)", color: "#4ade80" }}>완료</span>
                  ) : (
                    <span className="text-xs px-2 py-0.5 rounded-full" style={{ backgroundColor: "rgba(255,255,255,0.05)", color: "#6b7280" }}>예정</span>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
