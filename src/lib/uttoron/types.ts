import type { SubjectCode } from "@/lib/syllabus/types";

export type CognitiveTriageType = "high_srs" | "hybrid" | "procedural";

export interface UttoronLectureBlueprint {
  itemKey: string; // e.g. 'P01:BL-01'
  partNumber: number;
  weekNumber: number;
  date: string; // YYYY-MM-DD
  weekdayBn: string;
  weekdayEn: string;
  code: string; // e.g. 'BL-01'
  subjectLabel: string; // e.g. 'বাংলা সাহিত্য-০১'
  subjectCode: Exclude<SubjectCode, "other" | "departmental">;
  syllabusText: string;
  memorizingPart?: string;
  digestPages: string[]; // e.g. ['104-115']
  cognitiveTriage: CognitiveTriageType;
  triageNote: string;
  writtenBridge: string;
}

export interface UttoronExamBlueprint {
  itemKey: string; // e.g. 'P01:WLE-01' or 'P01:MLE-01'
  partNumber: number;
  weekNumber: number;
  kind: "weekly" | "monthly";
  date: string; // YYYY-MM-DD
  weekdayBn: string;
  title: string;
  coversCodes: string[];
  totalMcqs: number;
  durationMinutes: number;
  negativeMark: number;
}

export interface UttoronPartBlueprint {
  partNumber: number;
  title: string;
  pdfFileName: string;
  dateRangeLabel: string;
  startDate: string;
  endDate: string;
  lectures: UttoronLectureBlueprint[];
  exams: UttoronExamBlueprint[];
}

export interface UttoronItemProgressDTO {
  itemKey: string;
  digestPreRead: boolean;
  classAttended: boolean;
  dailyExamDone: boolean;
  fsrsEncoded: boolean;
  examScore: number | null;
  notes: string | null;
  updatedAt: string;
}

export interface UttoronScheduleMilestone {
  kind: "pre_launch" | "class_today" | "exam_today" | "upcoming";
  daysUntilStart: number;
  headline: string;
  subheadline: string;
  lecture: UttoronLectureBlueprint | null;
  exam: UttoronExamBlueprint | null;
  dailyExamLecture: UttoronLectureBlueprint | null;
}
