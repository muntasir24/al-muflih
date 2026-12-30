import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import {
  bcsVocabCards,
  bcsVocabDailyLogs,
  bcsVocabNotes,
  userSettings,
} from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { getStudyDayNumber } from "@/lib/bcs/fsrs6";
import {
  detectSynonymInterference,
  STARTER_KHATA_NOTES,
} from "@/lib/bcs/pedagogy";
import { ensureUserVocabPreset } from "@/lib/bcs/vocab-server";

const wordFamilyZ = z
  .object({
    noun: z.string().trim().max(80).optional(),
    verb: z.string().trim().max(80).optional(),
    adj: z.string().trim().max(80).optional(),
    adv: z.string().trim().max(80).optional(),
  })
  .optional();

const noteInputZ = z.object({
  headword: z.string().trim().min(1).max(120),
  tier: z.enum(["active", "receptive"]).default("active"),
  receptiveMode: z
    .enum(["context", "spelling_type", "preposition_cloze"])
    .default("context"),
  corpusTier: z
    .enum(["ngsl", "awl_nawl", "editorial_idiom", "bcs_pyq"])
    .default("ngsl"),
  partOfSpeech: z.string().trim().max(24).default("v."),
  isUncountable: z.boolean().default(false),
  banglaMeaning: z.string().trim().min(1).max(240),
  englishMeaning: z.string().trim().max(300).optional(),
  contextSentence: z.string().trim().min(2).max(500),
  collocations: z.array(z.string().trim().max(100)).max(8).default([]),
  collocationPromptBn: z.string().trim().max(200).optional(),
  wordFamily: wordFamilyZ,
  mentalSceneBd: z.string().trim().max(260).optional(),
  khataNote: z.string().trim().max(400).optional(),
  anchorSynonym: z.string().trim().max(120).optional(),
  anchorAntonym: z.string().trim().max(120).optional(),
  tags: z.array(z.string().trim().max(40)).max(10).default([]),
});

const VOCAB_CORPUS_NOTE_CEILING = 2100;

const postBodyZ = z.union([
  z.object({ seedStarter: z.literal(true) }),
  z.object({
    notes: z.array(noteInputZ).min(1).max(50),
    bypassCeiling: z.boolean().optional(),
  }),
  noteInputZ,
]);

export async function GET(request: NextRequest) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const sp = request.nextUrl.searchParams;
  const q = (sp.get("q") ?? "").trim().toLowerCase();
  const tier = sp.get("tier");
  const tag = sp.get("tag");

  const rows = await db
    .select()
    .from(bcsVocabNotes)
    .where(eq(bcsVocabNotes.userId, owner.userId))
    .orderBy(desc(bcsVocabNotes.createdAt));

  const filtered = rows.filter((n) => {
    if (tier && (tier === "active" || tier === "receptive") && n.tier !== tier) {
      return false;
    }
    if (tag && !(n.tags ?? []).includes(tag)) {
      return false;
    }
    if (
      q &&
      !n.headword.toLowerCase().includes(q) &&
      !n.banglaMeaning.toLowerCase().includes(q) &&
      !(n.khataNote ?? "").toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  return NextResponse.json({ notes: filtered });
}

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

  const parsed = postBodyZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const [settingsRow, preset] = await Promise.all([
    db
      .select({
        timezone: userSettings.timezone,
        dayCutoffHour: userSettings.dayCutoffHour,
      })
      .from(userSettings)
      .where(eq(userSettings.userId, owner.userId))
      .limit(1),
    ensureUserVocabPreset(owner.userId),
  ]);

  const timezone = settingsRow[0]?.timezone ?? "Asia/Dhaka";
  const rolloverHour = settingsRow[0]?.dayCutoffHour ?? 4;
  const now = new Date();
  const todayLogical = getLogicalDateString(timezone, rolloverHour, now);
  const todayStudyDay = getStudyDayNumber(now, timezone, rolloverHour);

  const incomingList =
    "seedStarter" in parsed.data
      ? STARTER_KHATA_NOTES
      : "notes" in parsed.data
      ? parsed.data.notes
      : [parsed.data];

  const [existingNotes, existingCards] = await Promise.all([
    db
      .select()
      .from(bcsVocabNotes)
      .where(eq(bcsVocabNotes.userId, owner.userId)),
    db
      .select({
        noteId: bcsVocabCards.noteId,
        stability: bcsVocabCards.stability,
      })
      .from(bcsVocabCards)
      .where(eq(bcsVocabCards.userId, owner.userId)),
  ]);

  const existingHeadwords = new Set(
    existingNotes.map((n) => n.normalizedHeadword)
  );

  const minStabByNote = new Map<string, number | null>();
  for (const c of existingCards) {
    if (c.stability === null) continue;
    const prev = minStabByNote.get(c.noteId);
    if (prev === undefined || prev === null || c.stability < prev) {
      minStabByNote.set(c.noteId, c.stability);
    }
  }

  const toInsert = incomingList.filter((item) => {
    const norm = item.headword.trim().toLowerCase();
    if (existingHeadwords.has(norm)) return false;
    existingHeadwords.add(norm);
    return true;
  });

  if (toInsert.length === 0) {
    return NextResponse.json(
      { error: "All provided words already exist in your Note Khata Vault." },
      { status: 409 }
    );
  }

  const bypassCeiling =
    "bypassCeiling" in parsed.data ? Boolean(parsed.data.bypassCeiling) : false;
  if (
    !("seedStarter" in parsed.data) &&
    !bypassCeiling &&
    existingNotes.length + toInsert.length > VOCAB_CORPUS_NOTE_CEILING
  ) {
    return NextResponse.json(
      {
        error: `2,100-Word Corpus Ceiling Reached (${existingNotes.length}/${VOCAB_CORPUS_NOTE_CEILING}). Per the Scientific Vocabulary Plan, prune low-yield words or focus on FSRS-6 consolidation to prevent review overload.`,
      },
      { status: 400 }
    );
  }

  const interferenceWarnings = detectSynonymInterference(
    toInsert,
    existingNotes.map((n) => ({
      headword: n.headword,
      banglaMeaning: n.banglaMeaning,
      anchorSynonym: n.anchorSynonym,
      minStability: minStabByNote.get(n.id) ?? null,
    }))
  );

  const insertedNotes = await db
    .insert(bcsVocabNotes)
    .values(
      toInsert.map((item) => ({
        userId: owner.userId,
        headword: item.headword.trim(),
        normalizedHeadword: item.headword.trim().toLowerCase(),
        tier: item.tier,
        receptiveMode: item.receptiveMode,
        corpusTier: item.corpusTier,
        partOfSpeech: item.partOfSpeech,
        isUncountable: item.isUncountable,
        banglaMeaning: item.banglaMeaning.trim(),
        englishMeaning: item.englishMeaning?.trim() || null,
        contextSentence: item.contextSentence.trim(),
        collocations: item.collocations,
        collocationPromptBn: item.collocationPromptBn?.trim() || null,
        wordFamily: item.wordFamily ?? {},
        mentalSceneBd: item.mentalSceneBd?.trim() || null,
        khataNote: item.khataNote?.trim() || null,
        anchorSynonym: item.anchorSynonym?.trim() || null,
        anchorAntonym: item.anchorAntonym?.trim() || null,
        tags: item.tags,
        createdLogDate: todayLogical,
        updatedAt: now,
      }))
    )
    .returning();

  const cardRowsToInsert: Array<typeof bcsVocabCards.$inferInsert> = [];
  for (const n of insertedNotes) {
    if (n.tier === "active") {
      cardRowsToInsert.push({
        userId: owner.userId,
        presetId: preset.id,
        noteId: n.id,
        cardKind: "active_cloze",
        state: 0,
        dueAt: now,
      });
      // Sibling burying: Card 2 (collocation recall) unlocks tomorrow
      cardRowsToInsert.push({
        userId: owner.userId,
        presetId: preset.id,
        noteId: n.id,
        cardKind: "active_collocation",
        state: 0,
        dueAt: now,
        buriedUntilStudyDay: todayStudyDay + 1,
      });
    } else {
      cardRowsToInsert.push({
        userId: owner.userId,
        presetId: preset.id,
        noteId: n.id,
        cardKind:
          n.receptiveMode === "spelling_type"
            ? "receptive_type"
            : "receptive_context",
        state: 0,
        dueAt: now,
      });
    }
  }

  await db.insert(bcsVocabCards).values(cardRowsToInsert);

  // Update daily log count
  const existingDaily = await db
    .select()
    .from(bcsVocabDailyLogs)
    .where(
      and(
        eq(bcsVocabDailyLogs.userId, owner.userId),
        eq(bcsVocabDailyLogs.logDate, todayLogical)
      )
    )
    .limit(1);

  if (existingDaily[0]) {
    await db
      .update(bcsVocabDailyLogs)
      .set({
        newNotesAdded: existingDaily[0].newNotesAdded + insertedNotes.length,
        updatedAt: now,
      })
      .where(eq(bcsVocabDailyLogs.id, existingDaily[0].id));
  } else {
    const [y, m, d] = todayLogical.split("-").map(Number);
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    await db.insert(bcsVocabDailyLogs).values({
      userId: owner.userId,
      logDate: todayLogical,
      isWeekendSwap: dow === 5 || dow === 6,
      newNotesAdded: insertedNotes.length,
      updatedAt: now,
    });
  }

  return NextResponse.json(
    {
      createdCount: insertedNotes.length,
      cardsCreated: cardRowsToInsert.length,
      skippedDuplicates: incomingList.length - insertedNotes.length,
      interferenceWarnings,
      notes: insertedNotes,
    },
    { status: 201 }
  );
}
