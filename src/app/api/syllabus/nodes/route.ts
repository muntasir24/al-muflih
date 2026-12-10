import { randomUUID } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { and, count, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { syllabusNodes } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";

const createNodeSchema = z.object({
  parentId: z.string().uuid(),
  title: z.string().trim().min(1).max(160),
  nodeType: z.enum(["section", "topic", "subtopic"]).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  marksWeight: z.number().int().min(0).max(200).optional(),
  bookPage: z.string().trim().max(24).nullable().optional(),
  examTags: z.array(z.string().trim().max(32)).max(8).optional(),
  notesMd: z.string().max(4000).nullable().optional(),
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

  const parsed = createNodeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const {
    parentId,
    title,
    nodeType,
    priority,
    marksWeight,
    bookPage,
    examTags,
    notesMd,
  } = parsed.data;

  const [parent] = await db
    .select()
    .from(syllabusNodes)
    .where(
      and(eq(syllabusNodes.id, parentId), eq(syllabusNodes.userId, owner.userId))
    )
    .limit(1);

  if (!parent) {
    return NextResponse.json({ error: "Parent node not found" }, { status: 404 });
  }

  const [siblingCount] = await db
    .select({ value: count() })
    .from(syllabusNodes)
    .where(
      and(
        eq(syllabusNodes.userId, owner.userId),
        eq(syllabusNodes.parentId, parentId)
      )
    );

  const id = randomUUID();
  const depth = parent.depth + 1;
  const resolvedType = nodeType ?? (depth === 1 ? "topic" : "subtopic");

  const [created] = await db
    .insert(syllabusNodes)
    .values({
      id,
      userId: owner.userId,
      parentId: parent.id,
      path: `${parent.path}.${id}`,
      depth,
      sortOrder: Number(siblingCount?.value ?? 0) + 1,
      title,
      subjectCode: parent.subjectCode,
      nodeType: resolvedType,
      priority: priority ?? "medium",
      marksWeight: marksWeight ?? 0,
      bookPage: bookPage ?? null,
      examTags: examTags ?? [],
      notesMd: notesMd ?? null,
    })
    .returning();

  return NextResponse.json({ node: created }, { status: 201 });
}
