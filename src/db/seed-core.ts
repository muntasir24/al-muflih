import { randomUUID } from "crypto";
import { eq } from "drizzle-orm";
import { db } from "./index";
import { syllabusNodes, exams, examTopics } from "./schema";

export async function seedStarterWorkspaceForUser(userId: string): Promise<{
  seeded: boolean;
  message: string;
}> {
  const existingNodes = await db
    .select({ id: syllabusNodes.id })
    .from(syllabusNodes)
    .where(eq(syllabusNodes.userId, userId))
    .limit(1);

  if (existingNodes.length > 0) {
    return {
      seeded: false,
      message: "Starter subjects & exams are already loaded for your account.",
    };
  }

  const banglaId = randomUUID();
  const karokId = randomUUID();
  const englishId = randomUUID();
  const gkId = randomUUID();
  const gkStaticId = randomUUID();
  const gkCurrentId = randomUUID();
  const deptId = randomUUID();
  const dldId = randomUUID();
  const flipFlopsId = randomUUID();

  await db.insert(syllabusNodes).values([
    {
      id: banglaId,
      userId,
      parentId: null,
      path: banglaId,
      depth: 0,
      sortOrder: 1,
      title: "Bangla",
      subjectCode: "bangla",
      nodeType: "subject",
    },
    {
      id: karokId,
      userId,
      parentId: banglaId,
      path: `${banglaId}.${karokId}`,
      depth: 1,
      sortOrder: 1,
      title: "Karok (কারক ও বিভক্তি)",
      subjectCode: "bangla",
      nodeType: "topic",
      priority: "high",
    },
    {
      id: englishId,
      userId,
      parentId: null,
      path: englishId,
      depth: 0,
      sortOrder: 2,
      title: "English",
      subjectCode: "english",
      nodeType: "subject",
    },
    {
      id: gkId,
      userId,
      parentId: null,
      path: gkId,
      depth: 0,
      sortOrder: 3,
      title: "GK (General Knowledge)",
      subjectCode: "gk",
      nodeType: "subject",
    },
    {
      id: gkStaticId,
      userId,
      parentId: gkId,
      path: `${gkId}.${gkStaticId}`,
      depth: 1,
      sortOrder: 1,
      title: "Static GK",
      subjectCode: "gk",
      nodeType: "section",
    },
    {
      id: gkCurrentId,
      userId,
      parentId: gkId,
      path: `${gkId}.${gkCurrentId}`,
      depth: 1,
      sortOrder: 2,
      title: "Monthly Current Affairs",
      subjectCode: "gk",
      nodeType: "section",
    },
    {
      id: deptId,
      userId,
      parentId: null,
      path: deptId,
      depth: 0,
      sortOrder: 4,
      title: "Departmental Topic",
      subjectCode: "departmental",
      nodeType: "subject",
    },
    {
      id: dldId,
      userId,
      parentId: deptId,
      path: `${deptId}.${dldId}`,
      depth: 1,
      sortOrder: 1,
      title: "Digital Logic Design (DLD)",
      subjectCode: "departmental",
      nodeType: "section",
      priority: "high",
    },
    {
      id: flipFlopsId,
      userId,
      parentId: dldId,
      path: `${deptId}.${dldId}.${flipFlopsId}`,
      depth: 2,
      sortOrder: 1,
      title: "Sequential Circuits / Flip-Flops",
      subjectCode: "departmental",
      nodeType: "subtopic",
      priority: "urgent",
    },
  ]);

  const petrobanglaId = randomUUID();
  const duExamId = randomUUID();

  await db.insert(exams).values([
    {
      id: petrobanglaId,
      userId,
      name: "Petrobangla Exam",
      notes: "Bangla, English, GK & Departmental syllabus",
    },
    {
      id: duExamId,
      userId,
      name: "DU Exam",
      notes: "Departmental Engineering & Core focus",
    },
  ]);

  await db.insert(examTopics).values([
    { userId, examId: petrobanglaId, nodeId: karokId, weight: 1.0 },
    { userId, examId: petrobanglaId, nodeId: dldId, weight: 1.0 },
    { userId, examId: duExamId, nodeId: dldId, weight: 1.0 },
  ]);

  return {
    seeded: true,
    message:
      "Loaded 9 starter syllabus nodes (Bangla, English, GK, DLD) and 2 target exams (Petrobangla, DU).",
  };
}
