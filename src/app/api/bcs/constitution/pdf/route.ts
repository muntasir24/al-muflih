import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { getApiOwner } from "@/lib/auth/owner";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const lang = request.nextUrl.searchParams.get("lang") === "bn" ? "bn" : "en";
  const localPath = path.resolve(
    /*turbopackIgnore: true*/ process.cwd(),
    "constituion",
    lang === "bn" ? "consitiuion-bangla.pdf" : "constitution-english.pdf"
  );

  if (fs.existsSync(localPath)) {
    const fileBuf = fs.readFileSync(localPath);
    return new NextResponse(fileBuf, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${
          lang === "bn" ? "constitution-bangla.pdf" : "constitution-english.pdf"
        }"`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  }

  const fallbackUrl =
    lang === "bn"
      ? "https://bdlaws.minlaw.gov.bd/act-print-957.html"
      : "https://bdlaws.minlaw.gov.bd/act-print-367.html";

  return NextResponse.redirect(fallbackUrl);
}
