import { randomUUID } from "crypto";
import { and, eq, gt, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  syllabusHtmlFiles,
  syllabusMcqs,
  syllabusNodes,
  syllabusYoutubeItems,
} from "@/db/schema";
import { ensureSixRootSubjects } from "./server";
import {
  BCS_NON_DEPT_BLUEPRINT,
  type SyllabusBlueprintNode,
} from "./bcs-non-dept-blueprint";
import type { SubjectCode } from "./types";

const NON_DEPT_SUBJECT_CODES: SubjectCode[] = [
  "bangla",
  "english",
  "gk",
  "math",
  "academic",
];

function normalizeKey(title: string): string {
  return title.trim().toLowerCase().replace(/\s+/g, " ");
}

function resolveNodeType(
  depth: number,
  hasChildren: boolean
): "section" | "topic" | "subtopic" {
  if (depth <= 1) return "section";
  if (hasChildren) return "topic";
  return depth === 2 ? "topic" : "subtopic";
}

/**
 * Cleanly rebuilds the unified Non-Departmental syllabus (200-mark PSC + বিসিএস প্রিলি ডাইজেস্ট)
 * under the 5 non-dept roots (Bangla, English, GK, Math, Academic).
 *
 * - Removes old/duplicate non-dept topics so the tree matches the exact 200-mark PSC + Book TOC.
 * - Preserves `Other Skill` and `Departmental` completely untouched.
 * - Preserves any uploaded HTML files or YouTube links by re-attaching them to their subject root
 *   before deleting old child nodes, so zero user study materials are ever lost.
 * - Inserts level-by-level in batches so Neon PostgreSQL finishes all 507 chapters in ~1 second.
 */
export async function rebuildNonDeptSyllabusForUser(userId: string): Promise<{
  removed: number;
  inserted: number;
  preservedFiles: number;
  preservedYoutube: number;
  preservedMcqs: number;
}> {
  await ensureSixRootSubjects(userId);

  const existingNodes = await db
    .select()
    .from(syllabusNodes)
    .where(
      and(
        eq(syllabusNodes.userId, userId),
        inArray(syllabusNodes.subjectCode, NON_DEPT_SUBJECT_CODES)
      )
    );

  const rootBySubject = new Map<string, typeof syllabusNodes.$inferSelect>();
  const oldChildren: Array<typeof syllabusNodes.$inferSelect> = [];

  for (const node of existingNodes) {
    if (node.depth === 0 && !rootBySubject.has(node.subjectCode)) {
      rootBySubject.set(node.subjectCode, node);
    } else if (node.depth > 0) {
      oldChildren.push(node);
    }
  }

  let preservedFiles = 0;
  let preservedYoutube = 0;
  let preservedMcqs = 0;
  const rescuedMcqs: Array<{
    id: string;
    subjectCode: SubjectCode;
    titleNorm: string;
  }> = [];
  const now = new Date();

  if (oldChildren.length > 0) {
    const oldChildIds = oldChildren.map((n) => n.id);
    const oldChildSubject = new Map(
      oldChildren.map((n) => [n.id, n.subjectCode])
    );
    const oldChildTitleNorm = new Map(
      oldChildren.map((n) => [n.id, normalizeKey(n.title)])
    );

    // Rescue any uploaded HTML files on old children by moving them to the subject root
    const attachedFiles = await db
      .select({ id: syllabusHtmlFiles.id, nodeId: syllabusHtmlFiles.nodeId })
      .from(syllabusHtmlFiles)
      .where(
        and(
          eq(syllabusHtmlFiles.userId, userId),
          inArray(syllabusHtmlFiles.nodeId, oldChildIds)
        )
      );

    for (const f of attachedFiles) {
      const subj = oldChildSubject.get(f.nodeId);
      const root = subj ? rootBySubject.get(subj) : undefined;
      if (root) {
        await db
          .update(syllabusHtmlFiles)
          .set({ nodeId: root.id, updatedAt: now })
          .where(eq(syllabusHtmlFiles.id, f.id));
        preservedFiles += 1;
      }
    }

    // Rescue any attached YouTube items on old children by moving them to the subject root
    const attachedYt = await db
      .select({
        id: syllabusYoutubeItems.id,
        nodeId: syllabusYoutubeItems.nodeId,
      })
      .from(syllabusYoutubeItems)
      .where(
        and(
          eq(syllabusYoutubeItems.userId, userId),
          inArray(syllabusYoutubeItems.nodeId, oldChildIds)
        )
      );

    for (const y of attachedYt) {
      const subj = oldChildSubject.get(y.nodeId);
      const root = subj ? rootBySubject.get(subj) : undefined;
      if (root) {
        try {
          await db
            .update(syllabusYoutubeItems)
            .set({ nodeId: root.id, updatedAt: now })
            .where(eq(syllabusYoutubeItems.id, y.id));
          preservedYoutube += 1;
        } catch {
          // Ignore unique constraint collision if same video already on root
        }
      }
    }

    // Rescue any saved MCQs on old children by temporarily moving them to the subject root
    const attachedMcqs = await db
      .select({
        id: syllabusMcqs.id,
        nodeId: syllabusMcqs.nodeId,
      })
      .from(syllabusMcqs)
      .where(
        and(
          eq(syllabusMcqs.userId, userId),
          inArray(syllabusMcqs.nodeId, oldChildIds)
        )
      );

    for (const m of attachedMcqs) {
      const subj = oldChildSubject.get(m.nodeId);
      const root = subj ? rootBySubject.get(subj) : undefined;
      if (root && subj) {
        try {
          await db
            .update(syllabusMcqs)
            .set({ nodeId: root.id, updatedAt: now })
            .where(eq(syllabusMcqs.id, m.id));
          preservedMcqs += 1;
          rescuedMcqs.push({
            id: m.id,
            subjectCode: subj,
            titleNorm: oldChildTitleNorm.get(m.nodeId) ?? "",
          });
        } catch {
          // Ignore unique (userId, nodeId, questionHash) collision if already on root
        }
      }
    }

    // Delete all old non-departmental child nodes cleanly
    await db
      .delete(syllabusNodes)
      .where(
        and(
          eq(syllabusNodes.userId, userId),
          inArray(syllabusNodes.subjectCode, NON_DEPT_SUBJECT_CODES),
          gt(syllabusNodes.depth, 0)
        )
      );
  }

  // Group rows by depth so every parent exists before children are batch-inserted
  const rowsByDepth = new Map<number, Array<typeof syllabusNodes.$inferInsert>>();

  function collectTree(params: {
    parentId: string;
    parentPath: string;
    depth: number;
    sortOrder: number;
    subjectCode: SubjectCode;
    item: SyllabusBlueprintNode;
  }): void {
    const { parentId, parentPath, depth, sortOrder, subjectCode, item } = params;
    const nodeId = randomUUID();
    const nodePath = `${parentPath}.${nodeId}`;
    const hasChildren = Boolean(item.children && item.children.length > 0);

    const bucket = rowsByDepth.get(depth) ?? [];
    bucket.push({
      id: nodeId,
      userId,
      parentId,
      path: nodePath,
      depth,
      sortOrder,
      title: item.title,
      subjectCode,
      nodeType: resolveNodeType(depth, hasChildren),
      priority: item.priority ?? "medium",
      marksWeight: item.marksWeight ?? 0,
      bookPage: item.bookPage ?? null,
      examTags: item.examTags ?? [],
      notesMd: item.notesMd ?? null,
    });
    rowsByDepth.set(depth, bucket);

    if (item.children && item.children.length > 0) {
      for (let idx = 0; idx < item.children.length; idx++) {
        collectTree({
          parentId: nodeId,
          parentPath: nodePath,
          depth: depth + 1,
          sortOrder: idx + 1,
          subjectCode,
          item: item.children[idx],
        });
      }
    }
  }

  for (const rootSpec of BCS_NON_DEPT_BLUEPRINT) {
    const rootNode = rootBySubject.get(rootSpec.subjectCode);
    if (!rootNode) continue;

    await db
      .update(syllabusNodes)
      .set({
        marksWeight: rootSpec.rootMarks,
        examTags: [],
        updatedAt: now,
      })
      .where(eq(syllabusNodes.id, rootNode.id));

    for (let i = 0; i < rootSpec.children.length; i++) {
      collectTree({
        parentId: rootNode.id,
        parentPath: rootNode.path,
        depth: 1,
        sortOrder: i + 1,
        subjectCode: rootSpec.subjectCode,
        item: rootSpec.children[i],
      });
    }
  }

  let inserted = 0;
  const sortedDepths = Array.from(rowsByDepth.keys()).sort((a, b) => a - b);
  const BATCH_SIZE = 100;
  const newNodeBySubjectTitle = new Map<string, string>();

  for (const depth of sortedDepths) {
    const rows = rowsByDepth.get(depth) ?? [];
    for (let i = 0; i < rows.length; i += BATCH_SIZE) {
      const chunk = rows.slice(i, i + BATCH_SIZE);
      await db.insert(syllabusNodes).values(chunk);
      inserted += chunk.length;
      for (const row of chunk) {
        if (row.id) {
          newNodeBySubjectTitle.set(
            `${row.subjectCode}::${normalizeKey(row.title)}`,
            row.id
          );
        }
      }
    }
  }

  // Re-attach rescued MCQs to matching new chapter titles when present
  for (const mcq of rescuedMcqs) {
    if (!mcq.titleNorm) continue;
    const targetNodeId = newNodeBySubjectTitle.get(
      `${mcq.subjectCode}::${mcq.titleNorm}`
    );
    if (!targetNodeId) continue;
    try {
      await db
        .update(syllabusMcqs)
        .set({ nodeId: targetNodeId, updatedAt: now })
        .where(eq(syllabusMcqs.id, mcq.id));
    } catch {
      // Leave safely on subject root if target already holds same questionHash
    }
  }

  return {
    removed: oldChildren.length,
    inserted,
    preservedFiles,
    preservedYoutube,
    preservedMcqs,
  };
}

/**
 * Non-destructive merge seeder (adds missing chapters without deleting anything).
 */
export async function seedBcsNonDeptSyllabusForUser(userId: string): Promise<{
  inserted: number;
  updated: number;
  skipped: number;
}> {
  await ensureSixRootSubjects(userId);

  const existingNodes = await db
    .select()
    .from(syllabusNodes)
    .where(
      and(eq(syllabusNodes.userId, userId), eq(syllabusNodes.isArchived, false))
    );

  const rootBySubject = new Map<string, typeof syllabusNodes.$inferSelect>();
  const childLookup = new Map<string, typeof syllabusNodes.$inferSelect>();

  for (const node of existingNodes) {
    if (node.depth === 0 && !rootBySubject.has(node.subjectCode)) {
      rootBySubject.set(node.subjectCode, node);
    }
    const key = `${node.parentId ?? "ROOT"}::${normalizeKey(node.title)}`;
    childLookup.set(key, node);
  }

  let inserted = 0;
  let updated = 0;
  let skipped = 0;
  const now = new Date();

  async function ensureNode(params: {
    parentId: string;
    parentPath: string;
    depth: number;
    sortOrder: number;
    subjectCode: SubjectCode;
    item: SyllabusBlueprintNode;
  }): Promise<void> {
    const { parentId, parentPath, depth, sortOrder, subjectCode, item } = params;
    const key = `${parentId}::${normalizeKey(item.title)}`;
    const existing = childLookup.get(key);
    const hasChildren = Boolean(item.children && item.children.length > 0);

    let nodeId: string;
    let nodePath: string;

    if (existing) {
      nodeId = existing.id;
      nodePath = existing.path;

      const patch: Partial<typeof syllabusNodes.$inferInsert> = {};
      if (item.bookPage && existing.bookPage !== item.bookPage) {
        patch.bookPage = item.bookPage;
      }
      if (existing.marksWeight === 0 && (item.marksWeight ?? 0) > 0) {
        patch.marksWeight = item.marksWeight;
      }
      if (!existing.notesMd && item.notesMd) patch.notesMd = item.notesMd;

      if (Object.keys(patch).length > 0) {
        await db
          .update(syllabusNodes)
          .set({ ...patch, updatedAt: now })
          .where(eq(syllabusNodes.id, existing.id));
        updated += 1;
      } else {
        skipped += 1;
      }
    } else {
      nodeId = randomUUID();
      nodePath = `${parentPath}.${nodeId}`;

      const [created] = await db
        .insert(syllabusNodes)
        .values({
          id: nodeId,
          userId,
          parentId,
          path: nodePath,
          depth,
          sortOrder,
          title: item.title,
          subjectCode,
          nodeType: resolveNodeType(depth, hasChildren),
          priority: item.priority ?? "medium",
          marksWeight: item.marksWeight ?? 0,
          bookPage: item.bookPage ?? null,
          examTags: item.examTags ?? [],
          notesMd: item.notesMd ?? null,
        })
        .returning();

      childLookup.set(key, created);
      inserted += 1;
    }

    if (item.children && item.children.length > 0) {
      for (let idx = 0; idx < item.children.length; idx++) {
        await ensureNode({
          parentId: nodeId,
          parentPath: nodePath,
          depth: depth + 1,
          sortOrder: idx + 1,
          subjectCode,
          item: item.children[idx],
        });
      }
    }
  }

  for (const rootSpec of BCS_NON_DEPT_BLUEPRINT) {
    const rootNode = rootBySubject.get(rootSpec.subjectCode);
    if (!rootNode) continue;

    await db
      .update(syllabusNodes)
      .set({
        marksWeight: rootSpec.rootMarks,
        examTags: [],
        updatedAt: now,
      })
      .where(eq(syllabusNodes.id, rootNode.id));

    for (let i = 0; i < rootSpec.children.length; i++) {
      await ensureNode({
        parentId: rootNode.id,
        parentPath: rootNode.path,
        depth: 1,
        sortOrder: i + 1,
        subjectCode: rootSpec.subjectCode,
        item: rootSpec.children[i],
      });
    }
  }

  return { inserted, updated, skipped };
}
