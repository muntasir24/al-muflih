import { eq } from "drizzle-orm";
import { db } from "@/db";
import { uttoronCourseLogs } from "@/db/schema";
import type { UttoronItemProgressDTO } from "./types";

export async function loadUttoronProgressMap(
  userId: string
): Promise<Record<string, UttoronItemProgressDTO>> {
  const rows = await db
    .select()
    .from(uttoronCourseLogs)
    .where(eq(uttoronCourseLogs.userId, userId));

  const map: Record<string, UttoronItemProgressDTO> = {};
  for (const r of rows) {
    map[r.itemKey] = {
      itemKey: r.itemKey,
      digestPreRead: r.digestPreRead,
      classAttended: r.classAttended,
      dailyExamDone: r.dailyExamDone,
      fsrsEncoded: r.fsrsEncoded,
      examScore: r.examScore ?? null,
      notes: r.notes ?? null,
      updatedAt: r.updatedAt.toISOString(),
    };
  }
  return map;
}
