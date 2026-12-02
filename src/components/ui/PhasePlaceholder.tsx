import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";

interface PhasePlaceholderProps {
  phaseLabel: string;
  title: string;
  subtitle: string;
  upcomingItems: string[];
  dbTablesReady: string[];
}

export function PhasePlaceholder({
  phaseLabel,
  title,
  subtitle,
  upcomingItems,
  dbTablesReady,
}: PhasePlaceholderProps) {
  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-10 sm:py-12">
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#52525B] hover:text-[#111111] mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        BACK TO DASHBOARD
      </Link>

      <div className="card-featured overflow-hidden">
        <div className="bg-[#16A34A] text-white text-[11px] font-mono font-bold px-6 py-2 tracking-wider uppercase border-b border-[#111111]">
          ★ {phaseLabel}
        </div>

        <div className="p-6 sm:p-8">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111111]">
            {title}
          </h1>
          <p className="text-sm sm:text-base text-[#52525B] mt-2">{subtitle}</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8 pt-6 border-t border-[#E4E4DF]">
            <div>
              <span className="badge-black text-[10px] font-mono px-2.5 py-1 mb-3">
                PLANNED FEATURES
              </span>
              <ul className="space-y-2.5 text-sm text-[#111111] mt-3">
                {upcomingItems.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="text-[#16A34A] font-bold">▪</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#FBFBF8] border border-[#111111] p-5">
              <span className="badge-yellow text-[10px] font-mono px-2.5 py-1 border border-[#111111]">
                POSTGRES 18 TABLES LIVE
              </span>
              <ul className="space-y-2.5 text-xs font-mono text-[#111111] mt-4">
                {dbTablesReady.map((tbl) => (
                  <li key={tbl} className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0" />
                    <span>{tbl}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
