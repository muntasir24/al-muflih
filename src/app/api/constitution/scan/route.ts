import { NextRequest, NextResponse } from "next/server";
import { getApiOwner } from "@/lib/auth/owner";
import { extractConstitutionFromBookImages } from "@/lib/constitution/gemini-constitution";

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      images?: Array<{ mimeType: string; base64Data: string }>;
    };

    const images = Array.isArray(body.images) ? body.images.slice(0, 3) : [];
    if (images.length === 0) {
      return NextResponse.json(
        { error: "Please attach 1–3 Constitution Digest page images." },
        { status: 400 }
      );
    }

    const drafts = await extractConstitutionFromBookImages(owner.userId, images);
    return NextResponse.json({ ok: true, drafts });
  } catch (err) {
    console.error("Constitution Digest scan failed:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to scan Digest pages.",
      },
      { status: 500 }
    );
  }
}
