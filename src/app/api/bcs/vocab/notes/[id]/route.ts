import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { bcsVocabCards, bcsVocabNotes, userSettings } from "@/db/schema";
import { getApiOwner } from "@/lib/auth/owner";
import { getLogicalDateString } from "@/lib/utils";
import { getStudyDayNumber } from "@/lib/bcs/fsrs6";
import { ensureUserVocabPreset } from "@/lib/bcs/vocab-server";

const patchNoteZ = z.object({
  headword: z.string().trim().min(1).max(120).optional(),
  tier: z.enum(["active", "receptive"]).optional(),
  receptiveMode: z
    .enum(["context", "spelling_type", "preposition_cloze"])
    .optional(),
  partOfSpeech: z.string().trim().max(24).optional(),
  isUncountable: z.boolean().optional(),
  banglaMeaning: z.string().trim().min(1).max(240).optional(),
  englishMeaning: z.string().trim().max(300).nullable().optional(),
  contextSentence: z.string().trim().min(2).max(500).optional(),
  collocations: z.array(z.string().trim().max(100)).max(8).optional(),
  collocationPromptBn: z.string().trim().max(200).nullable().optional(),
  wordFamily: z
    .object({
      noun: z.string().trim().max(80).optional(),
      verb: z.string().trim().max(80).optional(),
      adj: z.string().trim().max(80).optional(),
      adv: z.string().trim().max(80).optional(),
    })
    .optional(),
  mentalSceneBd: z.string().trim().max(260).nullable().optional(),
  khataNote: z.string().trim().max(400).nullable().optional(),
  anchorSynonym: z.string().trim().max(120).nullable().optional(),
  anchorAntonym: z.string().trim().max(120).nullable().optional(),
  tags: z.array(z.string().trim().max(40)).max(10).optional(),
  clearLeechSurgery: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid note id" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = patchNoteZ.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const now = new Date();
  const d = parsed.data;
  const updateSet: Record<string, unknown> = { updatedAt: now };

  if (d.headword !== undefined) {
    updateSet.headword = d.headword;
    updateSet.normalizedHeadword = d.headword.toLowerCase();
  }
  if (d.tier !== undefined) updateSet.tier = d.tier;
  if (d.receptiveMode !== undefined) updateSet.receptiveMode = d.receptiveMode;
  if (d.partOfSpeech !== undefined) updateSet.partOfSpeech = d.partOfSpeech;
  if (d.isUncountable !== undefined) updateSet.isUncountable = d.isUncountable;
  if (d.banglaMeaning !== undefined) updateSet.banglaMeaning = d.banglaMeaning;
  if (d.englishMeaning !== undefined) updateSet.englishMeaning = d.englishMeaning;
  if (d.contextSentence !== undefined) updateSet.contextSentence = d.contextSentence;
  if (d.collocations !== undefined) updateSet.collocations = d.collocations;
  if (d.collocationPromptBn !== undefined) {
    updateSet.collocationPromptBn = d.collocationPromptBn;
  }
  if (d.wordFamily !== undefined) updateSet.wordFamily = d.wordFamily;
  if (d.mentalSceneBd !== undefined) updateSet.mentalSceneBd = d.mentalSceneBd;
  if (d.khataNote !== undefined) updateSet.khataNote = d.khataNote;
  if (d.anchorSynonym !== undefined) updateSet.anchorSynonym = d.anchorSynonym;
  if (d.anchorAntonym !== undefined) updateSet.anchorAntonym = d.anchorAntonym;
  if (d.tags !== undefined) updateSet.tags = d.tags;

  const [updated] = await db
    .update(bcsVocabNotes)
    .set(updateSet)
    .where(
      and(eq(bcsVocabNotes.id, id), eq(bcsVocabNotes.userId, owner.userId))
    )
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Note not found" }, { status: 404 });
  }

  if (d.tier !== undefined || d.receptiveMode !== undefined) {
    const [noteCards, settingsRows, preset] = await Promise.all([
      db
        .select()
        .from(bcsVocabCards)
        .where(
          and(
            eq(bcsVocabCards.noteId, id),
            eq(bcsVocabCards.userId, owner.userId)
          )
        ),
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

    const timezone = settingsRows[0]?.timezone ?? "Asia/Dhaka";
    const rolloverHour = settingsRows[0]?.dayCutoffHour ?? 4;
    const todayLogical = getLogicalDateString(timezone, rolloverHour, now);
    const todayStudyDay = getStudyDayNumber(now, timezone, rolloverHour);

    const primaryCard =
      noteCards.find((c) => c.cardKind !== "active_collocation") ??
      noteCards[0];
    const collocationCard = noteCards.find(
      (c) =>
        c.cardKind === "active_collocation" && c.id !== primaryCard?.id
    );

    if (updated.tier === "active") {
      if (primaryCard) {
        if (primaryCard.cardKind !== "active_cloze" || primaryCard.suspended) {
          await db
            .update(bcsVocabCards)
            .set({
              cardKind: "active_cloze",
              suspended: false,
              updatedAt: now,
            })
            .where(eq(bcsVocabCards.id, primaryCard.id));
        }
      } else {
        await db.insert(bcsVocabCards).values({
          userId: owner.userId,
          presetId: preset.id,
          noteId: updated.id,
          cardKind: "active_cloze",
          state: 0,
          dueAt: now,
        });
      }

      if (collocationCard) {
        if (collocationCard.suspended) {
          await db
            .update(bcsVocabCards)
            .set({ suspended: false, updatedAt: now })
            .where(eq(bcsVocabCards.id, collocationCard.id));
        }
      } else {
        await db.insert(bcsVocabCards).values({
          userId: owner.userId,
          presetId: preset.id,
          noteId: updated.id,
          cardKind: "active_collocation",
          state: 0,
          dueAt: now,
          buriedUntilStudyDay:
            updated.createdLogDate === todayLogical
              ? todayStudyDay + 1
              : null,
        });
      }
    } else {
      const targetKind =
        updated.receptiveMode === "spelling_type"
          ? "receptive_type"
          : "receptive_context";

      if (primaryCard) {
        if (primaryCard.cardKind !== targetKind || primaryCard.suspended) {
          await db
            .update(bcsVocabCards)
            .set({
              cardKind: targetKind,
              suspended: false,
              updatedAt: now,
            })
            .where(eq(bcsVocabCards.id, primaryCard.id));
        }
      } else {
        await db.insert(bcsVocabCards).values({
          userId: owner.userId,
          presetId: preset.id,
          noteId: updated.id,
          cardKind: targetKind,
          state: 0,
          dueAt: now,
        });
      }

      if (collocationCard) {
        if (collocationCard.reps === 0) {
          await db
            .delete(bcsVocabCards)
            .where(eq(bcsVocabCards.id, collocationCard.id));
        } else if (!collocationCard.suspended) {
          await db
            .update(bcsVocabCards)
            .set({ suspended: true, updatedAt: now })
            .where(eq(bcsVocabCards.id, collocationCard.id));
        }
      }
    }
  }

  if (d.clearLeechSurgery) {
    await db
      .update(bcsVocabCards)
      .set({ needsLeechSurgery: false, updatedAt: now })
      .where(
        and(
          eq(bcsVocabCards.noteId, id),
          eq(bcsVocabCards.userId, owner.userId)
        )
      );
  }

  return NextResponse.json({ note: updated });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const owner = await getApiOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid note id" }, { status: 400 });
  }

  const [deleted] = await db
    .delete(bcsVocabNotes)
    .where(
      and(eq(bcsVocabNotes.id, id), eq(bcsVocabNotes.userId, owner.userId))
    )
    .returning({ id: bcsVocabNotes.id });

  if (!deleted) {
    return NextResponse.json({ error: "Note not found" }, { status: 404 });
  }

  return NextResponse.json({ deleted: true, id: deleted.id });
}
