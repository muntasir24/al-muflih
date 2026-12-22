"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X, LogOut, Settings } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { useUiLanguage } from "./LanguageProvider";

const OVERVIEW_LINK = { href: "/dashboard", label: "Overview", bn: "ড্যাশবোর্ড" };

const IBADAH_LINKS = [{ href: "/ibadah", label: "Ibadah", bn: "ইবাদাহ" }];

const STUDY_LINKS = [
  { href: "/syllabus", label: "Syllabus", bn: "সিলেবাস" },
  { href: "/exams", label: "Exams", bn: "পরীক্ষা" },
  { href: "/vocab", label: "Vocab", bn: "ভোকাব" },
  { href: "/constitution", label: "Constitution", bn: "সংবিধান" },
  { href: "/writing", label: "Writing", bn: "রাইটিং" },
  { href: "/viva", label: "Viva", bn: "ভাইভা" },
  { href: "/newspaper", label: "Newspaper", bn: "পত্রিকা" },
];

const ANALYTICS_LINK = { href: "/analytics", label: "Analytics", bn: "বিশ্লেষণ" };

export function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, setLang } = useUiLanguage();
  const { data: session } = authClient.useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isSignedIn = Boolean(session?.user);

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 bg-white border-b-2 border-[#111111]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link
          href={isSignedIn ? "/dashboard" : "/"}
          className="flex flex-col leading-none shrink-0"
        >
          <span className="text-xl font-extrabold tracking-tight text-[#111111]">
            Al-Muflih<span className="text-[#16A34A]">.</span>
          </span>
          <span className="text-[11px] font-medium text-[#52525B] mt-0.5 font-bangla">
            {lang === "en" ? "Ibadah & Skill Tracker" : "ইবাদাহ ও দক্ষতা ট্র্যাকার"}
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-3 text-sm font-medium">
          <Link
            href={OVERVIEW_LINK.href}
            className={
              pathname?.startsWith(OVERVIEW_LINK.href)
                ? "text-[#111111] font-bold underline decoration-2 decoration-[#16A34A] underline-offset-8"
                : "text-[#52525B] hover:text-[#111111] transition-colors"
            }
          >
            {lang === "en" ? OVERVIEW_LINK.label : OVERVIEW_LINK.bn}
          </Link>

          <span className="h-5 w-[1.5px] bg-[#D4D4CE]" aria-hidden="true" />

          {/* Ibadah Section */}
          <div className="flex items-center gap-2 bg-[#ECFDF3] border border-[#16A34A] px-2.5 py-1">
            <span className="font-mono text-[9px] font-extrabold uppercase tracking-wider text-[#15803D]">
              Ibadah
            </span>
            {IBADAH_LINKS.map((item) => {
              const active = pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    active
                      ? "text-[#14532D] font-extrabold underline decoration-2 decoration-[#16A34A] underline-offset-4 text-xs"
                      : "text-[#15803D] hover:text-[#14532D] font-bold text-xs transition-colors"
                  }
                >
                  {lang === "en" ? item.label : item.bn}
                </Link>
              );
            })}
          </div>

          <span className="h-5 w-[1.5px] bg-[#D4D4CE]" aria-hidden="true" />

          {/* Study & BCS Section */}
          <div className="flex items-center gap-2.5 border border-[#E4E4DF] bg-[#FBFBF8] px-2.5 py-1">
            <span className="font-mono text-[9px] font-extrabold uppercase tracking-wider text-[#52525B]">
              Study
            </span>
            {STUDY_LINKS.map((item) => {
              const active = pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    active
                      ? "text-[#111111] font-extrabold underline decoration-2 decoration-[#111111] underline-offset-4 text-xs"
                      : "text-[#52525B] hover:text-[#111111] text-xs font-semibold transition-colors"
                  }
                >
                  {lang === "en" ? item.label : item.bn}
                </Link>
              );
            })}
          </div>

          <span className="h-5 w-[1.5px] bg-[#D4D4CE]" aria-hidden="true" />

          <Link
            href={ANALYTICS_LINK.href}
            className={
              pathname?.startsWith(ANALYTICS_LINK.href)
                ? "text-[#111111] font-bold underline decoration-2 decoration-[#16A34A] underline-offset-8"
                : "text-[#52525B] hover:text-[#111111] transition-colors"
            }
          >
            {lang === "en" ? ANALYTICS_LINK.label : ANALYTICS_LINK.bn}
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          <div
            className="inline-flex border-2 border-[#111111] text-xs font-bold select-none"
            role="group"
            aria-label="Language switch"
          >
            <button
              type="button"
              onClick={() => setLang("en")}
              className={`px-2.5 py-1 cursor-pointer transition-colors ${
                lang === "en"
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#111111] hover:bg-[#F4F4F0]"
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang("bn")}
              className={`px-2.5 py-1 cursor-pointer font-bangla transition-colors ${
                lang === "bn"
                  ? "bg-[#111111] text-white"
                  : "bg-white text-[#111111] hover:bg-[#F4F4F0]"
              }`}
            >
              বাং
            </button>
          </div>

          {isSignedIn ? (
            <>
              <Link
                href="/settings"
                title="Settings"
                className="hidden sm:inline-flex items-center justify-center w-9 h-9 border-2 border-[#111111] bg-white hover:bg-[#F4F4F0] transition-colors"
              >
                <Settings className="w-4 h-4" />
              </Link>
              <button
                type="button"
                onClick={handleSignOut}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border-2 border-[#111111] bg-white hover:bg-[#111111] hover:text-white transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{lang === "en" ? "Sign Out" : "সাইন আউট"}</span>
              </button>
            </>
          ) : (
            <div className="hidden sm:flex items-center gap-3">
              <Link
                href="/auth/sign-in"
                className="text-sm font-semibold text-[#111111] hover:text-[#16A34A] transition-colors"
              >
                {lang === "en" ? "Sign In" : "সাইন ইন"}
              </Link>
              <Link
                href="/auth/sign-up"
                className="btn-primary px-4 py-1.5 text-xs sm:text-sm"
              >
                {lang === "en" ? "Open Workspace" : "শুরু করুন"}
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-9 h-9 border-2 border-[#111111] bg-white"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[#E4E4DF] bg-white px-4 py-4 space-y-3">
          <Link
            href={OVERVIEW_LINK.href}
            onClick={() => setMobileOpen(false)}
            className="block py-2 px-3 text-sm font-bold border border-[#E4E4DF] bg-[#FBFBF8]"
          >
            {lang === "en" ? OVERVIEW_LINK.label : OVERVIEW_LINK.bn}
          </Link>

          <div className="border border-[#16A34A] bg-[#ECFDF3] p-2.5 space-y-1">
            <div className="px-1 font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#15803D]">
              Ibadah Section
            </div>
            {IBADAH_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block py-1.5 px-2 text-sm font-bold text-[#14532D] hover:bg-[#DCFCE7]"
              >
                {lang === "en" ? item.label : item.bn}
              </Link>
            ))}
          </div>

          <div className="border border-[#111111] bg-[#FBFBF8] p-2.5 space-y-1">
            <div className="px-1 font-mono text-[10px] font-extrabold uppercase tracking-wider text-[#52525B]">
              Study &amp; BCS Section
            </div>
            {STUDY_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="block py-1.5 px-2 text-sm font-semibold text-[#111111] hover:bg-white"
              >
                {lang === "en" ? item.label : item.bn}
              </Link>
            ))}
          </div>

          <Link
            href={ANALYTICS_LINK.href}
            onClick={() => setMobileOpen(false)}
            className="block py-2 px-3 text-sm font-semibold border border-[#E4E4DF] hover:border-[#111111]"
          >
            {lang === "en" ? ANALYTICS_LINK.label : ANALYTICS_LINK.bn}
          </Link>
          <div className="pt-2 border-t border-[#E4E4DF] flex items-center gap-2">
            {isSignedIn ? (
              <>
                <Link
                  href="/settings"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 btn-outline-ink py-2 text-xs"
                >
                  Settings
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="flex-1 btn-outline-ink py-2 text-xs"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <Link
                href="/auth/sign-in"
                onClick={() => setMobileOpen(false)}
                className="w-full btn-primary py-2 text-xs"
              >
                {lang === "en" ? "Sign In / Start" : "সাইন ইন করুন"}
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
