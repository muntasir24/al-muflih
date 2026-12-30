import type { Metadata, Viewport } from "next";
import {
  Plus_Jakarta_Sans,
  Noto_Sans_Bengali,
  JetBrains_Mono,
  Amiri,
} from "next/font/google";
import { LanguageProvider } from "@/components/shell/LanguageProvider";
import { TopNav } from "@/components/shell/TopNav";
import { GlobalDbSaveSpinner } from "@/components/shell/GlobalDbSaveSpinner";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const notoSansBengali = Noto_Sans_Bengali({
  subsets: ["bengali", "latin"],
  variable: "--font-bangla",
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: ["400", "500", "700"],
  display: "swap",
});

const amiri = Amiri({
  subsets: ["arabic"],
  variable: "--font-arabic",
  weight: ["400", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Al-Muflih • Daily Ibadah & Spiritual Tracker",
  description:
    "Minimalist personal dashboard for daily 5 Wakt Salah, Surah Al-Mu'minun self-audit, Adhkar, and Quran Tafseer tracking.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#16A34A",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${jakarta.variable} ${notoSansBengali.variable} ${jetbrainsMono.variable} ${amiri.variable}`}
    >
      <body suppressHydrationWarning className="min-h-screen flex flex-col">
        <div className="h-[4px] w-full bg-[#16A34A]" />
        <LanguageProvider>
          <TopNav />
          <GlobalDbSaveSpinner />
          <div className="flex-1">{children}</div>
          <footer className="border-t border-[#E4E4DF] bg-white py-5 mt-16">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#52525B]">
              <span className="font-mono font-semibold text-[#111111]">
                AL-MUFLIH • DAILY IBADAH &amp; SPIRITUAL TRACKER
              </span>
              <span>
                $0/mo Stack · Neon Postgres 18 (ap-southeast-1) + Better Auth + Vercel (sin1)
              </span>
            </div>
          </footer>
        </LanguageProvider>
      </body>
    </html>
  );
}
