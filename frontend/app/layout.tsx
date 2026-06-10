import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const metadata: Metadata = {
  title: "F1 Cost Cap Tracker 2026",
  description: "2026 F1 Season team budget and expenditure tracker",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} h-full antialiased`}>
      <body className="min-h-screen flex flex-col" style={{ backgroundColor: "#0a0a0f", color: "#f1f5f9" }}>
        {/* Top navigation */}
        <header className="sticky top-0 z-50 border-b" style={{ borderColor: "rgba(255,255,255,0.07)", backgroundColor: "rgba(10,10,15,0.85)", backdropFilter: "blur(12px)" }}>
          <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg tracking-tight">
              <span className="text-red-500">F1</span>
              <span className="text-slate-200">Cost Cap</span>
              <span className="text-slate-500 font-normal text-sm">2026</span>
            </Link>
            <nav className="flex items-center gap-1 text-sm">
              <Link href="/" className="px-3 py-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
                Dashboard
              </Link>
              <Link href="/teams" className="px-3 py-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
                Teams
              </Link>
              <Link href="/races" className="px-3 py-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
                Races
              </Link>
              <Link href="/variance" className="px-3 py-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
                Variance
              </Link>
              <Link href="/simulator" className="px-3 py-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
                Simulator
              </Link>
              <Link href="/components" className="px-3 py-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
                Components
              </Link>
            </nav>
          </div>
        </header>

        {/* Disclaimer banner */}
        <div className="border-b text-xs px-4 py-2 flex items-center justify-center gap-2" style={{ borderColor: "rgba(251,191,36,0.2)", backgroundColor: "rgba(251,191,36,0.06)", color: "#a3a3a3" }}>
          <span style={{ color: "#fbbf24" }}>⚠</span>
          <span>이 사이트의 모든 비용 수치는 <strong style={{ color: "#d1d5db" }}>추정치</strong>입니다. 실제 팀 지출 데이터는 비공개이며, 공개된 사고 정보와 업계 단가를 기반으로 산출된 값입니다. 투자·분석 목적으로 사용하지 마세요.</span>
        </div>

        <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-8">
          {children}
        </main>

        <footer className="border-t text-center text-xs py-4" style={{ borderColor: "rgba(255,255,255,0.07)", color: "#6b7280" }}>
          추정치 기반 데이터 · FIA 공식 발표 및 언론 보도 참고 · 2026 F1 Season
        </footer>
        <Analytics />
      </body>
    </html>
  );
}
