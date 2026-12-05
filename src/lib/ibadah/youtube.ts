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
  source?: "youtube-data-api" | "innertube" | "html" | "rss-fallback";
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

const YT_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

function extractText(obj: unknown): string {
  if (!obj || typeof obj !== "object") return "";
  const rec = obj as Record<string, unknown>;
  if (typeof rec.simpleText === "string") return rec.simpleText;
  if (Array.isArray(rec.runs)) {
    return rec.runs
      .map((r) =>
        r &&
        typeof r === "object" &&
        typeof (r as { text?: unknown }).text === "string"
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

    if (
      rec.playlistVideoRenderer &&
      typeof rec.playlistVideoRenderer === "object"
    ) {
      const pvr = rec.playlistVideoRenderer as Record<string, unknown>;
      const videoId = typeof pvr.videoId === "string" ? pvr.videoId : "";
      if (videoId && !seenIds.has(videoId)) {
        seenIds.add(videoId);
        const title =
          extractText(pvr.title).trim() || `Video ${videosOut.length + 1}`;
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
      const endpoint = cir.continuationEndpoint as
        | Record<string, unknown>
        | undefined;
      const cmd = endpoint?.continuationCommand as
        | Record<string, unknown>
        | undefined;
      if (typeof cmd?.token === "string" && cmd.token.length > 0) {
        nextContinuation = cmd.token;
      }
    }

    if (
      rec.continuationCommand &&
      typeof rec.continuationCommand === "object" &&
      !nextContinuation
    ) {
      const cmd = rec.continuationCommand as Record<string, unknown>;
      if (typeof cmd.token === "string" && cmd.token.length > 0) {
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

function extractPlaylistMeta(data: Record<string, unknown>): {
  title: string;
  channelTitle: string | null;
} {
  const metadata = (data.metadata as Record<string, unknown> | undefined)
    ?.playlistMetadataRenderer as Record<string, unknown> | undefined;
  const titleFromMeta =
    typeof metadata?.title === "string" ? metadata.title.trim() : "";

  const header = data.header as Record<string, unknown> | undefined;
  const headerRenderer = header?.playlistHeaderRenderer as
    | Record<string, unknown>
    | undefined;
  const titleFromHeader = extractText(headerRenderer?.title).trim();
  const channelFromHeader = extractText(headerRenderer?.ownerText).trim();

  const pageHeader = (
    header?.pageHeaderRenderer as Record<string, unknown> | undefined
  )?.pageTitle;
  const titleFromPageHeader =
    typeof pageHeader === "string" ? pageHeader.trim() : "";

  return {
    title: titleFromMeta || titleFromHeader || titleFromPageHeader || "",
    channelTitle: channelFromHeader || null,
  };
}

/**
 * Strategy 0 (Optional, 100% reliable on Vercel): Official Free YouTube Data API v3
 * if YOUTUBE_API_KEY is present in environment variables.
 */
async function fetchViaOfficialYoutubeDataApi(
  playlistId: string
): Promise<FetchedYoutubePlaylist | null> {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (!apiKey) return null;

  try {
    let playlistTitle = "";
    let channelTitle: string | null = null;

    const metaRes = await fetch(
      `https://www.googleapis.com/youtube/v3/playlists?part=snippet&id=${encodeURIComponent(
        playlistId
      )}&key=${encodeURIComponent(apiKey)}`,
      { cache: "no-store" }
    );
    if (metaRes.ok) {
      const metaJson = (await metaRes.json()) as {
        items?: Array<{ snippet?: { title?: string; channelTitle?: string } }>;
      };
      playlistTitle = metaJson.items?.[0]?.snippet?.title?.trim() ?? "";
      channelTitle = metaJson.items?.[0]?.snippet?.channelTitle?.trim() ?? null;
    }

    const videos: FetchedYoutubeVideo[] = [];
    const seen = new Set<string>();
    let pageToken = "";
    let pages = 0;

    while (pages < 12) {
      pages += 1;
      const url = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&maxResults=50&playlistId=${encodeURIComponent(
        playlistId
      )}&key=${encodeURIComponent(apiKey)}${
        pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ""
      }`;
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) break;
      const json = (await res.json()) as {
        nextPageToken?: string;
        items?: Array<{
          snippet?: {
            title?: string;
            resourceId?: { videoId?: string };
          };
        }>;
      };
      for (const item of json.items ?? []) {
        const vid = item.snippet?.resourceId?.videoId;
        const t = item.snippet?.title?.trim() ?? "";
        if (
          vid &&
          !seen.has(vid) &&
          t !== "Private video" &&
          t !== "Deleted video"
        ) {
          seen.add(vid);
          videos.push({
            youtubeVideoId: vid,
            title: t || `Video ${videos.length + 1}`,
            durationText: null,
            position: videos.length + 1,
          });
        }
      }
      if (!json.nextPageToken) break;
      pageToken = json.nextPageToken;
    }

    if (videos.length === 0) return null;

    return {
      youtubePlaylistId: playlistId,
      playlistUrl: `https://www.youtube.com/playlist?list=${playlistId}`,
      title: playlistTitle || `YouTube Playlist (${playlistId})`,
      channelTitle,
      videos,
      source: "youtube-data-api",
    };
  } catch {
    return null;
  }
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

/**
 * Strategy 1 (Zero API Key): Fetch the playlist HTML to extract YouTube's live
 * public `INNERTUBE_API_KEY` & `INNERTUBE_CLIENT_VERSION`, then call InnerTube `browse`
 * (`VL<playlistId>`) AND parse `ytInitialData` directly — fetching ALL 30 to 600+ videos!
 */
async function fetchViaYoutubePageAndInnerTube(
  playlistId: string
): Promise<FetchedYoutubePlaylist | null> {
  try {
    const playlistUrl = `https://www.youtube.com/playlist?list=${encodeURIComponent(
      playlistId
    )}&hl=en`;

    const pageRes = await fetch(playlistUrl, {
      headers: {
        "User-Agent": YT_USER_AGENT,
        "Accept-Language": "en-US,en;q=0.9",
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        Cookie: "SOCS=CAESHAgBEhJnd3NfMjAyMzA4MTAtMF9SQzIaAmVuIAEaBgiAo_CmBg; PREF=hl=en&gl=US",
      },
      cache: "no-store",
    });

    if (!pageRes.ok) return null;
    const html = await pageRes.text();

    // Dynamically grab YouTube's public InnerTube key & version from the HTML
    const apiKeyMatch = html.match(/"INNERTUBE_API_KEY"\s*:\s*"([^"]+)"/);
    const clientVerMatch = html.match(
      /"INNERTUBE_CLIENT_VERSION"\s*:\s*"([^"]+)"/
    );
    const visitorMatch = html.match(/"VISITOR_DATA"\s*:\s*"([^"]+)"/);

    const innertubeKey = apiKeyMatch?.[1] ?? null;
    const clientVersion = clientVerMatch?.[1] ?? "2.20250501.00.00";
    const visitorData = visitorMatch?.[1] ?? undefined;

    const clientContext = {
      client: {
        clientName: "WEB",
        clientVersion,
        hl: "en",
        gl: "US",
        ...(visitorData ? { visitorData } : {}),
      },
    };

    const callBrowse = async (
      payload: Record<string, unknown>
    ): Promise<Record<string, unknown> | null> => {
      if (!innertubeKey) return null;
      const res = await fetch(
        `https://www.youtube.com/youtubei/v1/browse?key=${encodeURIComponent(
          innertubeKey
        )}&prettyPrint=false`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "User-Agent": YT_USER_AGENT,
            "Accept-Language": "en-US,en;q=0.9",
            "X-YouTube-Client-Name": "1",
            "X-YouTube-Client-Version": clientVersion,
            Origin: "https://www.youtube.com",
            Referer: playlistUrl,
          },
          body: JSON.stringify({
            context: clientContext,
            ...payload,
          }),
          cache: "no-store",
        }
      );
      if (!res.ok) return null;
      return (await res.json()) as Record<string, unknown>;
    };

    // 1A. Parse ytInitialData from the HTML first (handles both `= {...}` and `= JSON.parse('...')`)
    let initialData: Record<string, unknown> | null = null;
    const objectMarkers = [
      "var ytInitialData = {",
      'window["ytInitialData"] = {',
      "ytInitialData = {",
    ];
    for (const marker of objectMarkers) {
      const idx = html.indexOf(marker);
      if (idx !== -1) {
        const braceStart = idx + marker.length - 1;
        const jsonStr = extractBalancedJson(html, braceStart);
        if (jsonStr) {
          try {
            initialData = JSON.parse(jsonStr) as Record<string, unknown>;
            break;
          } catch {
            // continue
          }
        }
      }
    }

    // 1B. If HTML didn't yield ytInitialData (or had 0 videos), call InnerTube `browse` directly with the extracted key!
    let sourceTag: "innertube" | "html" = "html";
    let meta = initialData
      ? extractPlaylistMeta(initialData)
      : { title: "", channelTitle: null };

    const videos: FetchedYoutubeVideo[] = [];
    const seen = new Set<string>();
    let continuation: string | null = initialData
      ? walkForVideosAndContinuation(initialData, videos, seen)
      : null;

    if (videos.length === 0 && innertubeKey) {
      const browseId = playlistId.startsWith("VL")
        ? playlistId
        : `VL${playlistId}`;
      const browseJson = await callBrowse({ browseId });
      if (browseJson) {
        sourceTag = "innertube";
        meta = extractPlaylistMeta(browseJson);
        continuation = walkForVideosAndContinuation(browseJson, videos, seen);
      }
    }

    // 1C. Follow continuation pages (for >100 video playlists) using the extracted innertubeKey
    let pages = 0;
    while (continuation && innertubeKey && pages < 10) {
      pages += 1;
      const contJson = await callBrowse({ continuation });
      if (!contJson) break;
      const prevCount = videos.length;
      continuation = walkForVideosAndContinuation(contJson, videos, seen);
      if (videos.length === prevCount) break;
    }

    if (videos.length === 0) return null;

    return {
      youtubePlaylistId: playlistId,
      playlistUrl: `https://www.youtube.com/playlist?list=${playlistId}`,
      title: meta.title || `YouTube Playlist (${playlistId})`,
      channelTitle: meta.channelTitle,
      videos,
      source: sourceTag,
    };
  } catch {
    return null;
  }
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
      `https://www.youtube.com/feeds/videos.xml?playlist_id=${encodeURIComponent(
        playlistId
      )}`,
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
      source: "rss-fallback",
    };
  } catch {
    return null;
  }
}

/**
 * Fetches ALL videos in a YouTube playlist:
 * 1) Official YouTube Data API v3 (if optional free YOUTUBE_API_KEY env var is set)
 * 2) YouTube page + dynamically extracted INNERTUBE_API_KEY browse API (zero API key!)
 * 3) Atom RSS fallback (15 videos max)
 */
export async function fetchYoutubePlaylist(
  playlistId: string
): Promise<FetchedYoutubePlaylist> {
  const official = await fetchViaOfficialYoutubeDataApi(playlistId);
  if (official && official.videos.length > 0) {
    return official;
  }

  const pageAndInnerTube = await fetchViaYoutubePageAndInnerTube(playlistId);
  if (pageAndInnerTube && pageAndInnerTube.videos.length > 0) {
    return pageAndInnerTube;
  }

  const rss = await fetchPlaylistViaRssFallback(playlistId);
  if (rss) return rss;

  return {
    youtubePlaylistId: playlistId,
    playlistUrl: `https://www.youtube.com/playlist?list=${playlistId}`,
    title: `YouTube Playlist (${playlistId})`,
    channelTitle: null,
    videos: [],
    source: "rss-fallback",
  };
}


export interface FetchedYoutubeSingleVideo {
  youtubeVideoId: string;
  title: string;
  channelTitle: string | null;
  durationText: string | null;
  source: "youtube-data-api" | "oembed" | "fallback";
}

export type ParsedYoutubeInput =
  | { kind: "playlist"; playlistId: string; fallbackVideoId: string | null }
  | { kind: "video"; videoId: string };

/**
 * Extracts a standard 11-character YouTube video ID from any YouTube URL
 * (watch, youtu.be, shorts, live, embed) or raw 11-char video ID.
 */
export function extractYoutubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const seg = url.pathname.split("/").filter(Boolean)[0];
      if (seg && /^[A-Za-z0-9_-]{11}$/.test(seg)) return seg;
    }

    if (
      host === "youtube.com" ||
      host === "m.youtube.com" ||
      host === "music.youtube.com" ||
      host === "youtube-nocookie.com"
    ) {
      const vParam = url.searchParams.get("v");
      if (vParam && /^[A-Za-z0-9_-]{11}$/.test(vParam)) return vParam;

      const parts = url.pathname.split("/").filter(Boolean);
      if (
        parts.length >= 2 &&
        (parts[0] === "embed" ||
          parts[0] === "shorts" ||
          parts[0] === "live" ||
          parts[0] === "v") &&
        /^[A-Za-z0-9_-]{11}$/.test(parts[1])
      ) {
        return parts[1];
      }
    }
  } catch {
    const match = trimmed.match(
      /(?:v=|youtu\.be\/|shorts\/|live\/|embed\/)([A-Za-z0-9_-]{11})/
    );
    if (match?.[1]) return match[1];
  }

  return null;
}

/**
 * Auto-detects whether a pasted YouTube URL or ID is a full playlist or a single video.
 * Skips YouTube auto-generated Mix/Radio IDs (RD...) and private WL/LL lists in favor of the video.
 */
export function parseYoutubeInput(input: string): ParsedYoutubeInput | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const videoId = extractYoutubeVideoId(trimmed);

  // Raw 11-char video ID takes priority over playlist ID regex
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) {
    return { kind: "video", videoId: trimmed };
  }

  const playlistId = extractYoutubePlaylistId(trimmed);
  const isAutoMixOrPrivate =
    playlistId !== null &&
    (/^(RD|LL|WL)/i.test(playlistId) || playlistId === videoId);

  if (playlistId && !isAutoMixOrPrivate) {
    return {
      kind: "playlist",
      playlistId,
      fallbackVideoId: videoId,
    };
  }

  if (videoId) {
    return { kind: "video", videoId };
  }

  return null;
}

function formatIsoDuration(iso: string | undefined): string | null {
  if (!iso) return null;
  const match = iso.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!match) return null;
  const h = Number(match[1] ?? 0);
  const m = Number(match[2] ?? 0);
  const s = Number(match[3] ?? 0);
  if (h === 0 && m === 0 && s === 0) return null;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (h > 0) return `${h}:${pad(m)}:${pad(s)}`;
  return `${m}:${pad(s)}`;
}

/**
 * Fetches metadata for a single YouTube video:
 * 1) Official YouTube Data API v3 (if YOUTUBE_API_KEY is set)
 * 2) Public YouTube oEmbed endpoint (zero API key)
 * 3) Clean fallback
 */
export async function fetchYoutubeSingleVideo(
  videoId: string
): Promise<FetchedYoutubeSingleVideo> {
  const apiKey = process.env.YOUTUBE_API_KEY?.trim();
  if (apiKey) {
    try {
      const res = await fetch(
        `https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${encodeURIComponent(
          videoId
        )}&key=${encodeURIComponent(apiKey)}`,
        { cache: "no-store" }
      );
      if (res.ok) {
        const json = (await res.json()) as {
          items?: Array<{
            snippet?: { title?: string; channelTitle?: string };
            contentDetails?: { duration?: string };
          }>;
        };
        const item = json.items?.[0];
        const title = item?.snippet?.title?.trim();
        if (title) {
          return {
            youtubeVideoId: videoId,
            title,
            channelTitle: item?.snippet?.channelTitle?.trim() ?? null,
            durationText: formatIsoDuration(item?.contentDetails?.duration),
            source: "youtube-data-api",
          };
        }
      }
    } catch {
      // fall through to oEmbed
    }
  }

  try {
    const oembedRes = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(
        `https://www.youtube.com/watch?v=${videoId}`
      )}&format=json`,
      { cache: "no-store" }
    );
    if (oembedRes.ok) {
      const json = (await oembedRes.json()) as {
        title?: string;
        author_name?: string;
      };
      const title = json.title?.trim();
      if (title) {
        return {
          youtubeVideoId: videoId,
          title,
          channelTitle: json.author_name?.trim() ?? null,
          durationText: null,
          source: "oembed",
        };
      }
    }
  } catch {
    // fall through to minimal fallback
  }

  return {
    youtubeVideoId: videoId,
    title: `YouTube Video (${videoId})`,
    channelTitle: null,
    durationText: null,
    source: "fallback",
  };
}
