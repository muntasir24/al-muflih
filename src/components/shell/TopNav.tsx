"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X, LogOut, Settings } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { useUiLanguage } from "./LanguageProvider";

const NAV_LINKS = [
  { href: "/dashboard", label: "Overview", bn: "ড্যাশবোর্ড" },
  { href: "/ibadah", label: "Ibadah", bn: "ইবাদাহ" },
  { href: "/syllabus", label: "Syllabus", bn: "সিলেবাস" },
  { href: "/exams", label: "Exams", bn: "পরীক্ষা" },
  { href: "/analytics", label: "Analytics", bn: "বিশ্লেষণ" },
  { href: "/resources", label: "Resources", bn: "রিসোর্স" },
];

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

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
          {NAV_LINKS.map((item) => {
            const active = pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={
                  active
                    ? "text-[#111111] font-bold underline decoration-2 decoration-[#16A34A] underline-offset-8"
                    : "text-[#52525B] hover:text-[#111111] transition-colors"
                }
              >
                {lang === "en" ? item.label : item.bn}
              </Link>
            );
          })}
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
        <div className="md:hidden border-t border-[#E4E4DF] bg-white px-4 py-4 space-y-2">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className="block py-2 px-3 text-sm font-semibold border border-transparent hover:border-[#111111] hover:bg-[#FBFBF8]"
            >
              {lang === "en" ? item.label : item.bn}
            </Link>
          ))}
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
