import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getApiOwner } from "@/lib/auth/owner";
import { generateSpeakingHintsWithGemini } from "@/lib/bcs/gemini-assist";
import { getGeminiApiKey } from "@/lib/bcs/gemini-vocab";

const assistHintsZ = z
  .object({
    topicTitle: z.string().trim().max(240).optional().default(""),
    vivaDomain: z
      .enum([
        "personal_cadre",
        "star_competency",
        "home_district",
        "constitution_liberation",
        "economy_global",
        "ethics_crisis",
        "impromptu_speech",
      ])
      .default("constitution_liberation"),
    khataNoteSummary: z.string().max(500).nullable().optional(),
    collocations: z.array(z.string().max(120)).max(8).optional(),
    vivaProfile: z
      .object({
        honorsSubject: z.string().max(120).optional(),
        degreeTitle: z.string().max(120).optional(),
        homeDistrict: z.string().max(120).optional(),
        firstCadre: z.string().max(120).optional(),
        secondCadre: z.string().max(120).optional(),
      })
      .optional(),
    editorialCandidates: z
      .array(
        z.object({
          label: z.string().max(80),
          lang: z.enum(["en", "bn"]),
          title: z.string().trim().min(1).max(240),
          khataNoteSummary: z.string().max(500).nullable().optional(),
          collocations: z.array(z.string().max(120)).max(6).optional(),
        })
      )
      .max(5)
      .optional(),
  })
  .refine(
    (v) =>
      v.topicTitle.trim().length >= 2 ||
      (v.editorialCandidates !== undefined && v.editorialCandidates.length > 0),
    {
      message: "Provide either a topicTitle or at least one editorial candidate.",
    }
  );

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!getGeminiApiKey()) {
    return NextResponse.json(
      {
        error:
          "GEMINI_API_KEY_FREE is not set in .env.local. You can still type 3 short hints manually.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = assistHintsZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const result = await generateSpeakingHintsWithGemini({
      topicTitle: parsed.data.topicTitle,
      vivaDomain: parsed.data.vivaDomain,
      khataNoteSummary: parsed.data.khataNoteSummary ?? null,
      collocations: parsed.data.collocations,
      vivaProfile: parsed.data.vivaProfile,
      editorialCandidates: parsed.data.editorialCandidates,
    });
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to generate closed-book hints.";
    const status = message.includes("429") ? 429 : 502;
    return NextResponse.json({ error: message }, { status });
  }
}
