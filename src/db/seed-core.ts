import { randomUUID } from "crypto";
import { and, eq } from "drizzle-orm";
import { db } from "./index";
import { syllabusNodes, exams, examTopics } from "./schema";
import { ensureSixRootSubjects } from "@/lib/syllabus/server";

export async function seedStarterWorkspaceForUser(userId: string): Promise<{
  seeded: boolean;
  message: string;
}> {
  await ensureSixRootSubjects(userId);

  const existingExams = await db
    .select({ id: exams.id })
    .from(exams)
    .where(eq(exams.userId, userId))
    .limit(1);

  if (existingExams.length > 0) {
    return {
      seeded: false,
      message: "6 root subjects & starter exams are already loaded for your account.",
    };
  }

  const karokRows = await db
    .select({ id: syllabusNodes.id })
    .from(syllabusNodes)
    .where(
      and(
        eq(syllabusNodes.userId, userId),
        eq(syllabusNodes.subjectCode, "bangla"),
        eq(syllabusNodes.depth, 1)
      )
    )
    .limit(2);

  const petrobanglaId = randomUUID();
  const duExamId = randomUUID();

  await db.insert(exams).values([
    {
      id: petrobanglaId,
      userId,
      name: "Petrobangla Exam",
      notes: "Bangla, English, GK, Math & Academic syllabus",
    },
    {
      id: duExamId,
      userId,
      name: "DU Exam",
      notes: "Academic & Core focus",
    },
  ]);

  if (karokRows[0]) {
    await db.insert(examTopics).values([
      { userId, examId: petrobanglaId, nodeId: karokRows[0].id, weight: 1.0 },
    ]);
  }

  return {
    seeded: true,
    message:
      "Loaded 6 root subjects (Bangla with Karok & Sondhi, English, GK, Math, Academic, Other Skill) and 2 target exams.",
  };
}
