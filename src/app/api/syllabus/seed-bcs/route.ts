import { NextRequest, NextResponse } from "next/server";
import { getApiOwner } from "@/lib/auth/owner";
import {
  rebuildNonDeptSyllabusForUser,
  seedBcsNonDeptSyllabusForUser,
} from "@/lib/syllabus/seed-bcs-non-dept";

export async function POST(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let rebuild = true;
  try {
    const body = (await request.json()) as { rebuild?: boolean };
    if (typeof body?.rebuild === "boolean") {
      rebuild = body.rebuild;
    }
  } catch {
    // Default to clean rebuild when no JSON body is passed
  }

  try {
    if (rebuild) {
      const result = await rebuildNonDeptSyllabusForUser(owner.userId);
      return NextResponse.json({
        ok: true,
        mode: "rebuild",
        ...result,
      });
    }

    const result = await seedBcsNonDeptSyllabusForUser(owner.userId);
    return NextResponse.json({
      ok: true,
      mode: "merge",
      ...result,
    });
  } catch (err) {
    console.error("Failed to rebuild/seed BCS non-dept syllabus:", err);
    return NextResponse.json(
      { error: "Failed to rebuild Non-Departmental syllabus." },
      { status: 500 }
    );
  }
}
