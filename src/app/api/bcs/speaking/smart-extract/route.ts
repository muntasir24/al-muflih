import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getApiOwner } from "@/lib/auth/owner";
import { extractSpeakingAuditWithGemini } from "@/lib/bcs/gemini-assist";
import { getGeminiApiKey } from "@/lib/bcs/gemini-vocab";
import { parseNeonSpeakingAuditPaste } from "@/lib/bcs/speaking-parser";

const smartExtractZ = z.object({
  rawText: z.string().trim().min(10).max(25_000),
});

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = smartExtractZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Paste Gemini Neon's reply (at least 10 characters)." },
      { status: 400 }
    );
  }

  const localRes = parseNeonSpeakingAuditPaste(parsed.data.rawText);
  if (localRes.ok) {
    return NextResponse.json({ data: localRes.data, usedAi: false });
  }

  if (!getGeminiApiKey()) {
    return NextResponse.json(
      {
        error:
          "No JSON markers found and GEMINI_API_KEY_FREE is not configured for smart extraction.",
      },
      { status: 503 }
    );
  }

  try {
    const result = await extractSpeakingAuditWithGemini(parsed.data.rawText);
    return NextResponse.json({
      data: result.data,
      usedAi: true,
      modelUsed: result.modelUsed,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Smart Neon extraction failed.";
    const status = message.includes("429") ? 429 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
