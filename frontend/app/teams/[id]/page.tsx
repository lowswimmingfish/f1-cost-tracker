export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import Link from "next/link";
import { api } from "@/lib/api";
import { formatUSD, CATEGORY_LABEL, CATEGORY_COLOR } from "@/lib/utils";
import { CostCapBar } from "@/components/CostCapBar";
import { ExpenseTable } from "@/components/ExpenseTable";
import { TimelineChart } from "@/components/TimelineChart";

export default async function TeamDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [team, races, timeline, allTeams] = await Promise.all([
    api.team(id).catch(() => null),
    api.races(),
    api.timeline(id),
    api.teams(),
  ]);

  if (!team) notFound();

  const raceMap = Object.fromEntries(races.map((r) => [r.id, r.name.replace(" Grand Prix", " GP")]));

  // 카테고리별 합계
  const catTotals: Record<string, number> = {};
  for (const e of team.expenses) {
    catTotals[e.category] = (catTotals[e.category] ?? 0) + e.amount;
  }
  const catEntries = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-8">
      {/* 브레드크럼 */}
      <nav className="text-sm" style={{ color: "#6b7280" }}>
        <Link href="/teams" className="hover:text-white transition-colors">팀</Link>
        <span className="mx-2">/</span>
        <span style={{ color: "#f1f5f9" }}>{team.short_name}</span>
      </nav>

      {/* 팀 헤더 */}
      <div className="flex items-start gap-4">
        <div className="w-1 rounded-full h-16 flex-shrink-0" style={{ backgroundColor: team.color }} />
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{team.name}</h1>
          <p className="text-sm mt-1" style={{ color: "#6b7280" }}>2026 시즌</p>
          {team.note && <p className="text-xs mt-1 px-2 py-1 rounded" style={{ color: "#9ca3af", backgroundColor: "rgba(255,255,255,0.04)" }}>{team.note}</p>}
        </div>
      </div>

      {/* 요약 카드 */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "총 지출", value: formatUSD(team.total_spent) },
          { label: "잔여 예산", value: formatUSD(team.remaining) },
          { label: "사용률", value: `${team.used_pct}%` },
        ].map((s) => (
          <div key={s.label} className="rounded-xl p-4 border" style={{ backgroundColor: "rgba(255,255,255,0.03)", borderColor: "rgba(255,255,255,0.07)" }}>
            <p className="text-xs mb-1" style={{ color: "#6b7280" }}>{s.label}</p>
            <p className="text-lg font-bold font-mono">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Cost cap 바 */}
      <div className="rounded-xl border p-5" style={{ backgroundColor: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.07)" }}>
        <div className="flex justify-between text-sm mb-3">
          <span style={{ color: "#9ca3af" }}>코스트 캡 {formatUSD(team.base_cost_cap, true)}</span>
          <span style={{ color: "#9ca3af" }}>{formatUSD(team.remaining, true)} 남음</span>
        </div>
        <CostCapBar spent={team.total_spent} cap={team.base_cost_cap} color={team.color} showLabels={false} />
        <div className="h-2" />
      </div>

      {/* 카테고리 breakdown */}
      <section>
        <h2 className="text-base font-semibold mb-4">지출 카테고리</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {catEntries.map(([cat, amt]) => (
            <div key={cat} className="rounded-xl p-4 border" style={{ backgroundColor: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.07)" }}>
              <div className="flex items-center gap-2 mb-2">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: CATEGORY_COLOR[cat] }} />
                <span className="text-xs" style={{ color: "#9ca3af" }}>{CATEGORY_LABEL[cat] ?? cat}</span>
              </div>
              <p className="font-mono font-semibold">{formatUSD(amt, true)}</p>
              <p className="text-xs mt-0.5" style={{ color: "#6b7280" }}>
                {((amt / team.total_spent) * 100).toFixed(1)}%
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 타임라인 차트 */}
      <section className="rounded-xl border p-6" style={{ backgroundColor: "rgba(255,255,255,0.02)", borderColor: "rgba(255,255,255,0.07)" }}>
        <h2 className="text-base font-semibold mb-6">누적 지출 추이</h2>
        <TimelineChart data={timeline} teams={[team]} />
      </section>

      {/* 지출 내역 */}
      <section>
        <h2 className="text-base font-semibold mb-4">전체 지출 내역 ({team.expenses.length}건)</h2>
        <ExpenseTable expenses={team.expenses} races={raceMap} />
      </section>
    </div>
  );
}
