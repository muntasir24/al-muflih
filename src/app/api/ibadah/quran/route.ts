import { NextRequest, NextResponse } from "next/server";

function stripHtml(raw: string): string {
  return raw
    .replace(/<sup[^>]*>.*?<\/sup>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

interface RawQuranVerse {
  id: number;
  verse_number: number;
  verse_key: string;
  text_uthmani?: string;
  translations?: Array<{
    resource_id: number;
    text: string;
  }>;
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const surah = Math.min(114, Math.max(1, Number(sp.get("surah")) || 1));
  const page = Math.min(60, Math.max(1, Number(sp.get("page")) || 1));
  const perPage = Math.min(20, Math.max(5, Number(sp.get("perPage")) || 10));
  const bnId = Number(sp.get("bnId")) || 161; // Taisirul Quran (Bangla)
  const enId = Number(sp.get("enId")) || 20; // Saheeh International (English)

  const url =
    `https://api.quran.com/api/v4/verses/by_chapter/${surah}` +
    `?language=en&words=false&translations=${bnId},${enId}&fields=text_uthmani&per_page=${perPage}&page=${page}`;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);

  try {
    const res = await fetch(url, {
      signal: controller.signal,
      next: { revalidate: 60 * 60 * 24 * 30 }, // Quran text is immutable: cache 30 days
    });

    if (!res.ok) {
      throw new Error(`Quran.com API HTTP ${res.status}`);
    }

    const json = (await res.json()) as {
      verses?: RawQuranVerse[];
      pagination?: {
        per_page: number;
        current_page: number;
        next_page: number | null;
        total_pages: number;
        total_records: number;
      };
    };

    const verses = (json.verses ?? []).map((v) => {
      const bnTr = v.translations?.find((t) => t.resource_id === bnId);
      const enTr = v.translations?.find((t) => t.resource_id === enId);
      return {
        verseNumber: v.verse_number,
        verseKey: v.verse_key,
        arabic: v.text_uthmani ?? "",
        bangla: bnTr?.text ? stripHtml(bnTr.text) : "",
        english: enTr?.text ? stripHtml(enTr.text) : "",
      };
    });

    return NextResponse.json(
      {
        surah,
        verses,
        pagination: json.pagination ?? {
          per_page: perPage,
          current_page: page,
          next_page: null,
          total_pages: 1,
          total_records: verses.length,
        },
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
        },
      }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not load verses from Quran.com API v4.",
      },
      { status: 502 }
    );
  } finally {
    clearTimeout(timer);
  }
}
