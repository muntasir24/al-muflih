export interface FetchedYoutubeVideo {
  youtubeVideoId: string;
  title: string;
  durationText: string | null;
  position: number;
}

export interface FetchedYoutubePlaylist {
  youtubePlaylistId: string;
  playlistUrl: string;
  title: string;
  channelTitle: string | null;
  videos: FetchedYoutubeVideo[];
}

export const STARTER_QURAN_PLAYLISTS: Array<{
  youtubePlaylistId: string;
  playlistUrl: string;
  title: string;
  channelTitle: string;
  sortOrder: number;
}> = [
  {
    youtubePlaylistId: "PL2dRQaGGWZOBYkqSWcfhzetBvPKOUFkf4",
    playlistUrl:
      "https://www.youtube.com/playlist?list=PL2dRQaGGWZOBYkqSWcfhzetBvPKOUFkf4",
    title: "Your Daily Juz — Complete Qur'an Tafsir",
    channelTitle: "Ustadh Muhammad Tim Humble",
    sortOrder: 1,
  },
  {
    youtubePlaylistId: "PLYZxc42QNctUnn09Of4rBuakQhu-Q2qpc",
    playlistUrl:
      "https://www.youtube.com/playlist?list=PLYZxc42QNctUnn09Of4rBuakQhu-Q2qpc",
    title: "The Qur'an's Message — Juz Summaries",
    channelTitle: "Dr. Yasir Qadhi",
    sortOrder: 2,
  },
  {
    youtubePlaylistId: "PL9821CA747E7E0674",
    playlistUrl:
      "https://www.youtube.com/playlist?list=PL9821CA747E7E0674",
    title: "Stories of the Prophets",
    channelTitle: "Mufti Menk",
    sortOrder: 3,
  },
  {
    youtubePlaylistId: "PLD64379EEB8BFBDBD",
    playlistUrl:
      "https://www.youtube.com/playlist?list=PLD64379EEB8BFBDBD",
    title: "The End Series — Journey of the Hereafter",
    channelTitle: "Islamic Lectures",
    sortOrder: 4,
  },
];

export function extractYoutubePlaylistId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Direct playlist ID (e.g., PL...)
  if (/^[A-Za-z0-9_-]{12,64}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);
    const listParam = url.searchParams.get("list");
    if (listParam && /^[A-Za-z0-9_-]{10,64}$/.test(listParam)) {
      return listParam;
    }
  } catch {
    const match = trimmed.match(/[?&]list=([A-Za-z0-9_-]{10,64})/);
    if (match?.[1]) return match[1];
  }

  return null;
}

function extractBalancedJson(source: string, startIndex: number): string | null {
  let depth = 0;
  let inString = false;
  let escaped = false;
  let started = false;

  for (let i = startIndex; i < source.length; i++) {
    const ch = source[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      continue;
    }

    if (ch === "{") {
      depth += 1;
      started = true;
    } else if (ch === "}") {
      depth -= 1;
      if (started && depth === 0) {
        return source.slice(startIndex, i + 1);
      }
    }
  }
  return null;
}

function extractText(obj: unknown): string {
  if (!obj || typeof obj !== "object") return "";
  const rec = obj as Record<string, unknown>;
  if (typeof rec.simpleText === "string") return rec.simpleText;
  if (Array.isArray(rec.runs)) {
    return rec.runs
      .map((r) =>
        r && typeof r === "object" && typeof (r as { text?: unknown }).text === "string"
          ? (r as { text: string }).text
          : ""
      )
      .join("");
  }
  return "";
}

function walkForVideosAndContinuation(
  root: unknown,
  videosOut: FetchedYoutubeVideo[],
  seenIds: Set<string>
): string | null {
  let nextContinuation: string | null = null;
  const stack: unknown[] = [root];

  while (stack.length > 0) {
    const curr = stack.pop();
    if (!curr || typeof curr !== "object") continue;

    if (Array.isArray(curr)) {
      for (let i = curr.length - 1; i >= 0; i--) {
        stack.push(curr[i]);
      }
      continue;
    }

    const rec = curr as Record<string, unknown>;

    if (rec.playlistVideoRenderer && typeof rec.playlistVideoRenderer === "object") {
      const pvr = rec.playlistVideoRenderer as Record<string, unknown>;
      const videoId = typeof pvr.videoId === "string" ? pvr.videoId : "";
      if (videoId && !seenIds.has(videoId)) {
        seenIds.add(videoId);
        const title = extractText(pvr.title).trim() || `Video ${videosOut.length + 1}`;
        const duration = extractText(pvr.lengthText).trim() || null;
        videosOut.push({
          youtubeVideoId: videoId,
          title,
          durationText: duration,
          position: videosOut.length + 1,
        });
      }
      continue;
    }

    if (
      rec.continuationItemRenderer &&
      typeof rec.continuationItemRenderer === "object" &&
      !nextContinuation
    ) {
      const cir = rec.continuationItemRenderer as Record<string, unknown>;
      const endpoint = cir.continuationEndpoint as Record<string, unknown> | undefined;
      const cmd = endpoint?.continuationCommand as Record<string, unknown> | undefined;
      if (typeof cmd?.token === "string" && cmd.token.length > 0) {
        nextContinuation = cmd.token;
      }
    }

    for (const val of Object.values(rec)) {
      if (val && typeof val === "object") {
        stack.push(val);
      }
    }
  }

  return nextContinuation;
}

function decodeXmlEntities(str: string): string {
  return str
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'");
}

async function fetchPlaylistViaRssFallback(
  playlistId: string
): Promise<FetchedYoutubePlaylist | null> {
  try {
    const res = await fetch(
      `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(playlistId)}`,
      { cache: "no-store" }
    );
    if (!res.ok) return null;
    const xml = await res.text();
    const titleMatch = xml.match(/<title>([\s\S]*?)<\/title>/);
    const authorMatch = xml.match(/<author>\s*<name>([\s\S]*?)<\/name>/);

    const videos: FetchedYoutubeVideo[] = [];
    const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
    let m: RegExpExecArray | null;
    while ((m = entryRegex.exec(xml)) !== null) {
      const block = m[1];
      const vidMatch = block.match(/<yt:videoId>([^<]+)<\/yt:videoId>/);
      const tMatch = block.match(/<title>([\s\S]*?)<\/title>/);
      if (vidMatch?.[1]) {
        videos.push({
          youtubeVideoId: vidMatch[1].trim(),
          title: tMatch?.[1]
            ? decodeXmlEntities(tMatch[1].trim())
            : `Video ${videos.length + 1}`,
          durationText: null,
          position: videos.length + 1,
        });
      }
    }

    return {
      youtubePlaylistId: playlistId,
      playlistUrl: `https://www.youtube.com/playlist?list=${playlistId}`,
      title: titleMatch?.[1]
        ? decodeXmlEntities(titleMatch[1].trim())
        : `Playlist ${playlistId}`,
      channelTitle: authorMatch?.[1]
        ? decodeXmlEntities(authorMatch[1].trim())
        : null,
      videos,
    };
  } catch {
    return null;
  }
}

/**
 * Fetches a YouTube playlist's title, channel, and ALL videos (including continuation pages)
 * using zero API keys.
 */
export async function fetchYoutubePlaylist(
  playlistId: string
): Promise<FetchedYoutubePlaylist> {
  const playlistUrl = `https://www.youtube.com/playlist?list=${encodeURIComponent(
    playlistId
  )}`;

  try {
    const res = await fetch(playlistUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
      cache: "no-store",
    });

    if (!res.ok) {
      const rss = await fetchPlaylistViaRssFallback(playlistId);
      if (rss) return rss;
      throw new Error(`YouTube returned HTTP ${res.status}`);
    }

    const html = await res.text();
    const marker = "var ytInitialData = ";
    let idx = html.indexOf(marker);
    let jsonStart = -1;
    if (idx !== -1) {
      jsonStart = idx + marker.length;
    } else {
      const alt = 'window["ytInitialData"] = ';
      idx = html.indexOf(alt);
      if (idx !== -1) jsonStart = idx + alt.length;
    }

    if (jsonStart === -1) {
      const rss = await fetchPlaylistViaRssFallback(playlistId);
      if (rss) return rss;
      throw new Error("Could not parse YouTube playlist page.");
    }

    const jsonStr = extractBalancedJson(html, jsonStart);
    if (!jsonStr) {
      const rss = await fetchPlaylistViaRssFallback(playlistId);
      if (rss) return rss;
      throw new Error("Malformed YouTube playlist JSON.");
    }

    const initialData = JSON.parse(jsonStr) as Record<string, unknown>;

    // Extract playlist title & channel
    const metadata = (
      initialData.metadata as Record<string, unknown> | undefined
    )?.playlistMetadataRenderer as Record<string, unknown> | undefined;
    const titleFromMeta =
      typeof metadata?.title === "string" ? metadata.title.trim() : "";

    const header = initialData.header as Record<string, unknown> | undefined;
    const headerRenderer = header?.playlistHeaderRenderer as
      | Record<string, unknown>
      | undefined;
    const titleFromHeader = extractText(headerRenderer?.title).trim();
    const channelFromHeader = extractText(headerRenderer?.ownerText).trim();

    const videos: FetchedYoutubeVideo[] = [];
    const seen = new Set<string>();
    let continuation = walkForVideosAndContinuation(initialData, videos, seen);

    // Fetch continuation pages so even 200+ video playlists load completely
    let pages = 0;
    while (continuation && pages < 6) {
      pages += 1;
      try {
        const contRes = await fetch(
          "https://www.youtube.com/youtubei/v1/browse?prettyPrint=false",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
            },
            body: JSON.stringify({
              context: {
                client: {
                  clientName: "WEB",
                  clientVersion: "2.20250101.00.00",
                  hl: "en",
                  gl: "US",
                },
              },
              continuation,
            }),
            cache: "no-store",
          }
        );
        if (!contRes.ok) break;
        const contJson = (await contRes.json()) as unknown;
        continuation = walkForVideosAndContinuation(contJson, videos, seen);
      } catch {
        break;
      }
    }

    if (videos.length === 0) {
      const rss = await fetchPlaylistViaRssFallback(playlistId);
      if (rss && rss.videos.length > 0) return rss;
    }

    return {
      youtubePlaylistId: playlistId,
      playlistUrl: `https://www.youtube.com/playlist?list=${playlistId}`,
      title: titleFromMeta || titleFromHeader || `YouTube Playlist (${playlistId})`,
      channelTitle: channelFromHeader || null,
      videos,
    };
  } catch {
    const rss = await fetchPlaylistViaRssFallback(playlistId);
    if (rss) return rss;
    return {
      youtubePlaylistId: playlistId,
      playlistUrl: `https://www.youtube.com/playlist?list=${playlistId}`,
      title: `YouTube Playlist (${playlistId})`,
      channelTitle: null,
      videos: [],
    };
  }
}
