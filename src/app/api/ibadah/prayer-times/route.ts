import { NextRequest, NextResponse } from "next/server";
import { fetchMonthlyPrayerCalendar } from "@/lib/ibadah/aladhan";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const now = new Date();
  const year = Math.min(2100, Math.max(2020, Number(sp.get("year")) || now.getUTCFullYear()));
  const month = Math.min(12, Math.max(1, Number(sp.get("month")) || now.getUTCMonth() + 1));
  const city = (sp.get("city") || "Dhaka").trim().slice(0, 60);
  const country = (sp.get("country") || "Bangladesh").trim().slice(0, 60);
  const method = Math.min(23, Math.max(0, Number(sp.get("method") ?? 1)));
  const madhab = sp.get("madhab") === "shafi" ? "shafi" : "hanafi";

  try {
    const days = await fetchMonthlyPrayerCalendar({
      city,
      country,
      method,
      madhab,
      year,
      month,
      timeoutMs: 6000,
    });

    return NextResponse.json(
      { year, month, city, country, method, madhab, days },
      {
        headers: {
          "Cache-Control": "public, s-maxage=43200, stale-while-revalidate=86400",
        },
      }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not load prayer times from AlAdhan API.",
      },
      { status: 502 }
    );
  }
}
