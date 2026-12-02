import Link from "next/link";
import { count, eq } from "drizzle-orm";
import {
  CheckCircle2,
  Settings,
  ArrowRight,
  ArrowUpRight,
  Database,
} from "lucide-react";
import { requireOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { db } from "@/db";
import { userSettings, syllabusNodes, exams, duaVault } from "@/db/schema";
import { SeedButton } from "./SeedButton";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const owner = await requireOwner();

  const [settingsRows, nodeCountRows, examCountRows, duaCountRows] =
    await Promise.all([
      db
        .select()
        .from(userSettings)
        .where(eq(userSettings.userId, owner.userId))
        .limit(1),
      db
        .select({ value: count() })
        .from(syllabusNodes)
        .where(eq(syllabusNodes.userId, owner.userId)),
      db
        .select({ value: count() })
        .from(exams)
        .where(eq(exams.userId, owner.userId)),
      db
        .select({ value: count() })
        .from(duaVault)
        .where(eq(duaVault.userId, owner.userId)),
    ]);

  const settings = settingsRows[0];
  const nodeCount = Number(nodeCountRows[0]?.value ?? 0);
  const examCount = Number(examCountRows[0]?.value ?? 0);
  const duaCount = Number(duaCountRows[0]?.value ?? 0);

  const todayLogical = getLogicalDateString(
    settings?.timezone ?? "Asia/Dhaka",
    settings?.dayCutoffHour ?? 4
  );

  const modules = [
    {
      num: "01",
      title: "Daily Ibadah",
      metric: `${settings?.istighfarTarget ?? 100}`,
      unit: "/dhikr goal",
      subtitle: "5 Wakt · Tahajjud · Surahs · Quran",
      desc: "AlAdhan live Dhaka prayer times, Last-Third countdown, Quran with Bangla meaning & Dua Vault.",
      href: "/ibadah",
      featured: true,
    },
    {
      num: "02",
      title: "Syllabus & FSRS",
      metric: String(nodeCount),
      unit: "/topics",
      subtitle: "Bangla · English · GK · DLD",
      desc: "Nested syllabus tree, KaTeX notes, integrated Pomodoro timer, FSRS recall & Mistake Notebook.",
      href: "/syllabus",
      featured: false,
    },
    {
      num: "03",
      title: "Target Exams",
      metric: String(examCount),
      unit: "/exams",
      subtitle: "Petrobangla · DU · M:N Sync",
      desc: "Real-time SQL readiness calculation, marks weighting toggle, Mock Test log & SVAR Gantt chart.",
      href: "/exams",
      featured: false,
    },
    {
      num: "04",
      title: "Heatmap & Review",
      metric: String(duaCount),
      unit: "/duas saved",
      subtitle: "365-Day Grid · Radar · Muhasabah",
      desc: "Filtered emerald heatmap, Salah-Anchored Time Blocking, Sleep vs. Tahajjud correlation & export.",
      href: "/analytics",
      featured: false,
    },
  ];

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
      <section className="text-center max-w-2xl mx-auto mb-10">
        <span className="badge-emerald text-xs font-mono px-3 py-1 mb-4">
          BISMILLAH • {todayLogical} ({settings?.city ?? "Dhaka"})
        </span>

        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111111]">
          Assalamu Alaikum, {settings?.displayName || owner.name}
        </h1>

        <p className="mt-2 text-sm sm:text-base text-[#52525B]">
          Phase 1 Foundation is verified and live. Neon PostgreSQL 18 (19 tables) and Better Auth are active.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <SeedButton alreadySeeded={nodeCount > 0} />
          <Link href="/settings" className="btn-secondary px-4 py-1.5 text-xs">
            <Settings className="w-3.5 h-3.5" />
            Preferences ({(settings?.madhab ?? "hanafi").toUpperCase()})
          </Link>
        </div>
      </section>

      <section className="card-crisp px-5 py-3.5 mb-8 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[#15803D]">
            <CheckCircle2 className="w-4 h-4 text-[#16A34A]" />
            NEON POSTGRES 18 CONNECTED
          </span>
          <span className="text-[#52525B] font-mono">
            OWNER: <strong className="text-[#111111]">{owner.email}</strong>
          </span>
        </div>
        <Link
          href="/api/health"
          target="_blank"
          className="inline-flex items-center gap-1 font-mono font-bold text-[#16A34A] hover:underline"
        >
          <Database className="w-3.5 h-3.5" />
          /api/health
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </section>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
        {modules.map((mod) => (
          <div
            key={mod.num}
            className={`flex flex-col justify-between ${
              mod.featured ? "card-featured" : "card-crisp"
            }`}
          >
            <div>
              {mod.featured && (
                <div className="bg-[#16A34A] text-white text-[11px] font-mono font-bold text-center py-1.5 tracking-wider uppercase border-b border-[#111111]">
                  ★ NEXT UP • PHASE 2
                </div>
              )}

              <div className="p-6">
                <div className="flex items-center justify-between">
                  <span
                    className={`text-xs font-bold ${
                      mod.featured ? "text-[#16A34A]" : "text-[#52525B]"
                    }`}
                  >
                    {mod.title}
                  </span>
                  <span className="font-mono text-[11px] text-[#52525B]">
                    {mod.num}
                  </span>
                </div>

                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-4xl font-extrabold font-mono text-[#111111]">
                    {mod.metric}
                  </span>
                  <span className="text-xs font-mono text-[#52525B]">
                    {mod.unit}
                  </span>
                </div>

                <p className="text-xs font-bold text-[#111111] mt-2">
                  {mod.subtitle}
                </p>
                <p className="text-xs text-[#52525B] mt-2 leading-relaxed">
                  {mod.desc}
                </p>

                {mod.featured && (
                  <div className="mt-4">
                    <span className="badge-yellow text-[11px] px-2.5 py-1">
                      Dhaka · Hanafi Default
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 pt-0">
              <Link
                href={mod.href}
                className={`w-full py-2.5 text-xs ${
                  mod.featured ? "btn-emerald-flat" : "btn-outline-ink"
                }`}
              >
                <span>Open {mod.title}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
