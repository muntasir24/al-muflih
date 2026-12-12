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
import type { SyllabusBlueprintNode } from "./bcs-non-dept-blueprint";
import { DEPT_CSE_BLUEPRINT } from "./dept-cse-blueprint";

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
 * Cleanly rebuilds ONLY the `Departmental` (CSE / IT) syllabus tree.
 *
 * - Never touches Non-Departmental (`bangla`, `english`, `gk`, `math`, `academic`) or `other`.
 * - Preserves any uploaded HTML files or YouTube links on old Departmental children by
 *   re-attaching them to the `Departmental` root before deleting old child nodes.
 * - Inserts level-by-level in batches (BATCH_SIZE = 100) for fast Neon PostgreSQL writes.
 */
export async function rebuildDeptSyllabusForUser(userId: string): Promise<{
  removed: number;
  inserted: number;
  preservedFiles: number;
  preservedYoutube: number;
  preservedMcqs: number;
}> {
  await ensureSixRootSubjects(userId);

  const existingDeptNodes = await db
    .select()
    .from(syllabusNodes)
    .where(
      and(
        eq(syllabusNodes.userId, userId),
        eq(syllabusNodes.subjectCode, "departmental")
      )
    );

  let deptRoot = existingDeptNodes.find((n) => n.depth === 0);
  if (!deptRoot) {
    // Fallback safety if root was archived or missing
    const id = randomUUID();
    const [created] = await db
      .insert(syllabusNodes)
      .values({
        id,
        userId,
        parentId: null,
        path: id,
        depth: 0,
        sortOrder: 7,
        title: "Departmental",
        subjectCode: "departmental",
        nodeType: "subject",
        marksWeight: 0,
      })
      .returning();
    deptRoot = created;
  }

  const oldChildren = existingDeptNodes.filter((n) => n.depth > 0);
  let preservedFiles = 0;
  let preservedYoutube = 0;
  let preservedMcqs = 0;
  const rescuedMcqs: Array<{ id: string; titleNorm: string }> = [];
  const now = new Date();

  if (oldChildren.length > 0) {
    const oldChildIds = oldChildren.map((n) => n.id);
    const oldChildTitleNorm = new Map(
      oldChildren.map((n) => [n.id, normalizeKey(n.title)])
    );

    // Rescue any uploaded HTML files on old children by moving them to the Departmental root
    const attachedFiles = await db
      .select({ id: syllabusHtmlFiles.id })
      .from(syllabusHtmlFiles)
      .where(
        and(
          eq(syllabusHtmlFiles.userId, userId),
          inArray(syllabusHtmlFiles.nodeId, oldChildIds)
        )
      );

    for (const f of attachedFiles) {
      await db
        .update(syllabusHtmlFiles)
        .set({ nodeId: deptRoot.id, updatedAt: now })
        .where(eq(syllabusHtmlFiles.id, f.id));
      preservedFiles += 1;
    }

    // Rescue any attached YouTube items on old children by moving them to the Departmental root
    const attachedYt = await db
      .select({ id: syllabusYoutubeItems.id })
      .from(syllabusYoutubeItems)
      .where(
        and(
          eq(syllabusYoutubeItems.userId, userId),
          inArray(syllabusYoutubeItems.nodeId, oldChildIds)
        )
      );

    for (const y of attachedYt) {
      try {
        await db
          .update(syllabusYoutubeItems)
          .set({ nodeId: deptRoot.id, updatedAt: now })
          .where(eq(syllabusYoutubeItems.id, y.id));
        preservedYoutube += 1;
      } catch {
        // Ignore unique constraint collision if same video already on root
      }
    }

    // Rescue any saved MCQs on old Departmental children by temporarily moving them to the Departmental root
    const attachedMcqs = await db
      .select({ id: syllabusMcqs.id, nodeId: syllabusMcqs.nodeId })
      .from(syllabusMcqs)
      .where(
        and(
          eq(syllabusMcqs.userId, userId),
          inArray(syllabusMcqs.nodeId, oldChildIds)
        )
      );

    for (const m of attachedMcqs) {
      try {
        await db
          .update(syllabusMcqs)
          .set({ nodeId: deptRoot.id, updatedAt: now })
          .where(eq(syllabusMcqs.id, m.id));
        preservedMcqs += 1;
        rescuedMcqs.push({
          id: m.id,
          titleNorm: oldChildTitleNorm.get(m.nodeId) ?? "",
        });
      } catch {
        // Ignore unique (userId, nodeId, questionHash) collision if already on root
      }
    }

    // Delete all old Departmental child nodes cleanly
    await db
      .delete(syllabusNodes)
      .where(
        and(
          eq(syllabusNodes.userId, userId),
          eq(syllabusNodes.subjectCode, "departmental"),
          gt(syllabusNodes.depth, 0)
        )
      );
  }

  // Ensure Departmental root stays pinned last (sortOrder = 7)
  if (deptRoot.sortOrder !== 7) {
    await db
      .update(syllabusNodes)
      .set({ sortOrder: 7, updatedAt: now })
      .where(eq(syllabusNodes.id, deptRoot.id));
  }

  // Group rows by depth so every parent exists before children are batch-inserted
  const rowsByDepth = new Map<number, Array<typeof syllabusNodes.$inferInsert>>();

  function collectTree(params: {
    parentId: string;
    parentPath: string;
    depth: number;
    sortOrder: number;
    item: SyllabusBlueprintNode;
  }): void {
    const { parentId, parentPath, depth, sortOrder, item } = params;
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
      subjectCode: "departmental",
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
          item: item.children[idx],
        });
      }
    }
  }

  for (let i = 0; i < DEPT_CSE_BLUEPRINT.length; i++) {
    collectTree({
      parentId: deptRoot.id,
      parentPath: deptRoot.path,
      depth: 1,
      sortOrder: i + 1,
      item: DEPT_CSE_BLUEPRINT[i],
    });
  }

  let inserted = 0;
  const sortedDepths = Array.from(rowsByDepth.keys()).sort((a, b) => a - b);
  const BATCH_SIZE = 100;
  const newNodeByTitle = new Map<string, string>();

  for (const depth of sortedDepths) {
    const rows = rowsByDepth.get(depth) ?? [];
    for (let i = 0; i < rows.length; i += BATCH_SIZE) {
      const chunk = rows.slice(i, i + BATCH_SIZE);
      await db.insert(syllabusNodes).values(chunk);
      inserted += chunk.length;
      for (const row of chunk) {
        if (row.id) {
          newNodeByTitle.set(normalizeKey(row.title), row.id);
        }
      }
    }
  }

  // Re-attach rescued MCQs to matching new Departmental topic titles when present
  for (const mcq of rescuedMcqs) {
    if (!mcq.titleNorm) continue;
    const targetNodeId = newNodeByTitle.get(mcq.titleNorm);
    if (!targetNodeId) continue;
    try {
      await db
        .update(syllabusMcqs)
        .set({ nodeId: targetNodeId, updatedAt: now })
        .where(eq(syllabusMcqs.id, mcq.id));
    } catch {
      // Leave safely on Departmental root if target already holds same questionHash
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
 * Non-destructive merge seeder for Departmental (adds missing topics without deleting anything).
 */
export async function seedDeptCseSyllabusForUser(userId: string): Promise<{
  inserted: number;
  updated: number;
  skipped: number;
}> {
  await ensureSixRootSubjects(userId);

  const existingNodes = await db
    .select()
    .from(syllabusNodes)
    .where(
      and(
        eq(syllabusNodes.userId, userId),
        eq(syllabusNodes.subjectCode, "departmental"),
        eq(syllabusNodes.isArchived, false)
      )
    );

  const deptRoot = existingNodes.find((n) => n.depth === 0);
  if (!deptRoot) {
    return { inserted: 0, updated: 0, skipped: 0 };
  }

  const childLookup = new Map<string, typeof syllabusNodes.$inferSelect>();
  for (const node of existingNodes) {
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
    item: SyllabusBlueprintNode;
  }): Promise<void> {
    const { parentId, parentPath, depth, sortOrder, item } = params;
    const key = `${parentId}::${normalizeKey(item.title)}`;
    const existing = childLookup.get(key);
    const hasChildren = Boolean(item.children && item.children.length > 0);

    let nodeId: string;
    let nodePath: string;

    if (existing) {
      nodeId = existing.id;
      nodePath = existing.path;

      const patch: Partial<typeof syllabusNodes.$inferInsert> = {};
      if (!existing.notesMd && item.notesMd) patch.notesMd = item.notesMd;
      if (existing.marksWeight === 0 && (item.marksWeight ?? 0) > 0) {
        patch.marksWeight = item.marksWeight;
      }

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
          subjectCode: "departmental",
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
          item: item.children[idx],
        });
      }
    }
  }

  for (let i = 0; i < DEPT_CSE_BLUEPRINT.length; i++) {
    await ensureNode({
      parentId: deptRoot.id,
      parentPath: deptRoot.path,
      depth: 1,
      sortOrder: i + 1,
      item: DEPT_CSE_BLUEPRINT[i],
    });
  }

  return { inserted, updated, skipped };
}
