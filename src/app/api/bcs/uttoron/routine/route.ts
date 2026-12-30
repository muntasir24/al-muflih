import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsUttoronRoutineEvents, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { normalizeBanglaText } from "@/lib/bcs/uttoron-bangla";
import { parseUttoronRoutineUploadWithGemini } from "@/lib/bcs/gemini-uttoron";
import {
  isNeonProRoutineOutput,
  parseNeonProRoutinePaste,
} from "@/lib/bcs/uttoron-parser";
import { loadBcsUttoronWorkspaceData } from "@/lib/bcs/uttoron-server";

const parseUploadSchema = z.object({
  action: z.literal("parse_upload"),
  routinePartHint: z.string().trim().min(2).max(40).default("Part-02"),
  rawText: z.string().max(30000).optional(),
  fileBase64: z.string().max(8_500_000).optional(),
  fileMimeType: z.string().max(100).optional(),
});

const routineEventDraftSchema = z.object({
  seedKey: z.string().trim().min(3).max(80),
  routinePart: z.string().trim().min(2).max(40),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  dayLabelBn: z.string().max(40).optional().default(""),
  eventType: z.enum([
    "orientation",
    "subject_hack",
    "live_class",
    "daily_exam",
    "weekly_exam",
    "fortnightly_written",
    "monthly_exam",
    "mentoring",
  ]),
  titleBn: z.string().trim().min(1).max(320),
  titleEn: z.string().trim().min(1).max(320),
  lectureCode: z.string().trim().max(24).nullable().optional(),
  scopeLectureCodes: z.array(z.string().trim().max(24)).max(30).default([]),
  startTimeDhaka: z.string().trim().max(20).default("19:00"),
  windowHours: z.number().int().min(1).max(168).nullable().optional(),
  ramadanShifted: z.boolean().default(false),
  mcqCount: z.number().int().min(0).max(300).nullable().optional(),
  writtenMarks: z.number().int().min(0).max(300).nullable().optional(),
  durationMin: z.number().int().min(0).max(300).nullable().optional(),
  loadWeightOverride: z.number().min(0.05).max(1.5).nullable().optional(),
});

const commitPartSchema = z.object({
  action: z.literal("commit_part"),
  events: z.array(routineEventDraftSchema).min(1).max(150),
});

const postSchema = z.discriminatedUnion("action", [
  parseUploadSchema,
  commitPartSchema,
]);

const patchRoutineSchema = z.object({
  id: z.string().uuid(),
  isCompleted: z.boolean().optional(),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  personalNote: z.string().max(1000).nullable().optional(),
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

  const parsed = postSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const settingsRows = await db
    .select({
      timezone: userSettings.timezone,
      dayCutoffHour: userSettings.dayCutoffHour,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, owner.userId))
    .limit(1);

  const tz = settingsRows[0]?.timezone ?? "Asia/Dhaka";
  const cutoff = settingsRows[0]?.dayCutoffHour ?? 4;

  if (parsed.data.action === "parse_upload") {
    const d = parsed.data;
    if (!d.rawText?.trim() && !d.fileBase64) {
      return NextResponse.json(
        { error: "Upload a Part-02+ routine PDF/image or paste routine text." },
        { status: 400 }
      );
    }

    try {
      if (d.rawText && isNeonProRoutineOutput(d.rawText)) {
        const parsedNeon = parseNeonProRoutinePaste(
          d.rawText,
          d.routinePartHint
        );
        return NextResponse.json({
          ...parsedNeon,
          modelUsed: "gemini-4-neon-pro-paste",
        });
      }

      const result = await parseUttoronRoutineUploadWithGemini({
        routinePartHint: d.routinePartHint,
        rawText: d.rawText,
        inlineFile:
          d.fileBase64 && d.fileMimeType
            ? { base64Data: d.fileBase64, mimeType: d.fileMimeType }
            : undefined,
      });
      return NextResponse.json(result);
    } catch (err) {
      return NextResponse.json(
        {
          error:
            err instanceof Error
              ? err.message
              : "Could not parse routine upload.",
        },
        { status: 500 }
      );
    }
  }

  // commit_part: Upsert parsed events & auto-adjust calendar
  const now = new Date();
  for (const ev of parsed.data.events) {
    await db
      .insert(bcsUttoronRoutineEvents)
      .values({
        userId: owner.userId,
        seedKey: ev.seedKey,
        routinePart: ev.routinePart,
        eventDate: ev.eventDate,
        dayLabelBn: ev.dayLabelBn ? normalizeBanglaText(ev.dayLabelBn) : null,
        eventType: ev.eventType,
        titleBn: normalizeBanglaText(ev.titleBn),
        titleEn: normalizeBanglaText(ev.titleEn),
        lectureCode: ev.lectureCode ?? null,
        scopeLectureCodes: ev.scopeLectureCodes,
        startTimeDhaka: ev.startTimeDhaka,
        windowHours: ev.windowHours ?? null,
        ramadanShifted: ev.ramadanShifted,
        mcqCount: ev.mcqCount ?? null,
        writtenMarks: ev.writtenMarks ?? null,
        durationMin: ev.durationMin ?? null,
        loadWeightOverride: ev.loadWeightOverride ?? null,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [
          bcsUttoronRoutineEvents.userId,
          bcsUttoronRoutineEvents.seedKey,
        ],
        set: {
          routinePart: ev.routinePart,
          eventDate: ev.eventDate,
          dayLabelBn: ev.dayLabelBn ? normalizeBanglaText(ev.dayLabelBn) : null,
          eventType: ev.eventType,
          titleBn: normalizeBanglaText(ev.titleBn),
          titleEn: normalizeBanglaText(ev.titleEn),
          lectureCode: ev.lectureCode ?? null,
          scopeLectureCodes: ev.scopeLectureCodes,
          startTimeDhaka: ev.startTimeDhaka,
          windowHours: ev.windowHours ?? null,
          ramadanShifted: ev.ramadanShifted,
          mcqCount: ev.mcqCount ?? null,
          writtenMarks: ev.writtenMarks ?? null,
          durationMin: ev.durationMin ?? null,
          loadWeightOverride: ev.loadWeightOverride ?? null,
          updatedAt: now,
        },
      });
  }

  const workspace = await loadBcsUttoronWorkspaceData(owner.userId, tz, cutoff);
  return NextResponse.json({
    committedCount: parsed.data.events.length,
    workspace,
  });
}

export async function PATCH(request: NextRequest) {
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

  const parsed = patchRoutineSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const settingsRows = await db
    .select({
      timezone: userSettings.timezone,
      dayCutoffHour: userSettings.dayCutoffHour,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, owner.userId))
    .limit(1);

  const tz = settingsRows[0]?.timezone ?? "Asia/Dhaka";
  const cutoff = settingsRows[0]?.dayCutoffHour ?? 4;
  const now = new Date();
  const todayLogical = getLogicalDateString(tz, cutoff, now);

  const d = parsed.data;
  const updateSet: Record<string, unknown> = { updatedAt: now };
  if (d.isCompleted !== undefined) {
    updateSet.isCompleted = d.isCompleted;
    updateSet.completedLogDate = d.isCompleted ? todayLogical : null;
  }
  if (d.eventDate !== undefined) updateSet.eventDate = d.eventDate;
  if (d.personalNote !== undefined) updateSet.personalNote = d.personalNote;

  await db
    .update(bcsUttoronRoutineEvents)
    .set(updateSet)
    .where(
      and(
        eq(bcsUttoronRoutineEvents.id, d.id),
        eq(bcsUttoronRoutineEvents.userId, owner.userId)
      )
    );

  const workspace = await loadBcsUttoronWorkspaceData(owner.userId, tz, cutoff);
  return NextResponse.json({ workspace });
}
