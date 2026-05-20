import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

export const metadata: Metadata = {
  title: "F1 Cost Cap Tracker 2026",
  description: "2026 F1 시즌 팀별 예산 및 지출 현황",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${geist.variable} h-full antialiased`}>
      <body className="min-h-screen flex flex-col" style={{ backgroundColor: "#0a0a0f", color: "#f1f5f9" }}>
        {/* 상단 네비게이션 */}
        <header className="sticky top-0 z-50 border-b" style={{ borderColor: "rgba(255,255,255,0.07)", backgroundColor: "rgba(10,10,15,0.85)", backdropFilter: "blur(12px)" }}>
          <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg tracking-tight">
              <span className="text-red-500">F1</span>
              <span className="text-slate-200">Cost Cap</span>
              <span className="text-slate-500 font-normal text-sm">2026</span>
            </Link>
            <nav className="flex items-center gap-1 text-sm">
              <Link href="/" className="px-3 py-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
                대시보드
              </Link>
              <Link href="/teams" className="px-3 py-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
                팀
              </Link>
              <Link href="/races" className="px-3 py-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
                레이스
              </Link>
            </nav>
          </div>
        </header>

        <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-8">
          {children}
        </main>

        <footer className="border-t text-center text-xs py-4" style={{ borderColor: "rgba(255,255,255,0.07)", color: "#6b7280" }}>
          데이터 출처: FIA 공식 발표, 언론 보도, 추정치 포함 · 2026 F1 시즌
        </footer>
      </body>
    </html>
  );
}
