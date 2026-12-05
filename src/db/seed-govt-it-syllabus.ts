import { config } from "dotenv";
config({ path: ".env.local" });
config({ path: ".env" });

import { randomUUID } from "crypto";
import { and, eq } from "drizzle-orm";
import { db } from "./index";
import { syllabusNodes, user, userSettings } from "./schema";
import {
  BD_GOVT_IT_SYLLABUS_BLUEPRINT,
  type BlueprintNode,
} from "../lib/syllabus/govt-it-blueprint";
import type { SubjectCode } from "../lib/syllabus/types";

function normalizeKey(title: string): string {
  return title.trim().toLowerCase().replace(/\s+/g, " ");
}

async function resolveOwnerUserId(): Promise<string | null> {
  const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
  if (ownerEmail) {
    const [matched] = await db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, ownerEmail))
      .limit(1);
    if (matched) return matched.id;
  }

  const [firstSettings] = await db
    .select({ userId: userSettings.userId })
    .from(userSettings)
    .limit(1);
  if (firstSettings) return firstSettings.userId;

  const [firstUser] = await db.select({ id: user.id }).from(user).limit(1);
  return firstUser?.id ?? null;
}

export async function seedGovtItSyllabusForUser(userId: string): Promise<{
  inserted: number;
  skipped: number;
}> {
  const existingNodes = await db
    .select()
    .from(syllabusNodes)
    .where(and(eq(syllabusNodes.userId, userId), eq(syllabusNodes.isArchived, false)));

  // Index existing roots by subjectCode and existing children by parentId + normalized title
  const rootBySubject = new Map<string, typeof syllabusNodes.$inferSelect>();
  const childLookup = new Map<string, typeof syllabusNodes.$inferSelect>();

  for (const node of existingNodes) {
    if (node.depth === 0 && !rootBySubject.has(node.subjectCode)) {
      rootBySubject.set(node.subjectCode, node);
    }
    const parentKey = `${node.parentId ?? "ROOT"}::${normalizeKey(node.title)}`;
    childLookup.set(parentKey, node);
  }

  let inserted = 0;
  let skipped = 0;

  async function ensureNode(params: {
    parentId: string;
    parentPath: string;
    depth: number;
    sortOrder: number;
    subjectCode: SubjectCode;
    item: BlueprintNode;
  }): Promise<void> {
    const { parentId, parentPath, depth, sortOrder, subjectCode, item } = params;
    const key = `${parentId}::${normalizeKey(item.title)}`;
    const existing = childLookup.get(key);

    let nodeId: string;
    let nodePath: string;

    if (existing) {
      nodeId = existing.id;
      nodePath = existing.path;
      skipped += 1;

      // Non-destructively fill notesMd if existing node has none and blueprint provides sub-topics
      if (!existing.notesMd && item.notesMd) {
        await db
          .update(syllabusNodes)
          .set({ notesMd: item.notesMd, updatedAt: new Date() })
          .where(eq(syllabusNodes.id, existing.id));
      }
    } else {
      nodeId = randomUUID();
      nodePath = `${parentPath}.${nodeId}`;
      const nodeType =
        depth === 1 ? "section" : depth === 2 ? "topic" : "subtopic";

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
          nodeType,
          priority: item.priority ?? "medium",
          notesMd: item.notesMd ?? null,
        })
        .returning();

      childLookup.set(key, created);
      inserted += 1;
    }

    if (item.children && item.children.length > 0) {
      for (let i = 0; i < item.children.length; i++) {
        await ensureNode({
          parentId: nodeId,
          parentPath: nodePath,
          depth: depth + 1,
          sortOrder: i + 1,
          subjectCode,
          item: item.children[i],
        });
      }
    }
  }

  for (const blueprintRoot of BD_GOVT_IT_SYLLABUS_BLUEPRINT) {
    let rootNode = rootBySubject.get(blueprintRoot.subjectCode);

    if (!rootNode) {
      const id = randomUUID();
      const [createdRoot] = await db
        .insert(syllabusNodes)
        .values({
          id,
          userId,
          parentId: null,
          path: id,
          depth: 0,
          sortOrder: blueprintRoot.sortOrder,
          title: blueprintRoot.fallbackTitle,
          subjectCode: blueprintRoot.subjectCode,
          nodeType: "subject",
        })
        .returning();
      rootNode = createdRoot;
      rootBySubject.set(blueprintRoot.subjectCode, createdRoot);
      inserted += 1;
    }

    for (let i = 0; i < blueprintRoot.folders.length; i++) {
      await ensureNode({
        parentId: rootNode.id,
        parentPath: rootNode.path,
        depth: 1,
        sortOrder: i + 1,
        subjectCode: blueprintRoot.subjectCode,
        item: blueprintRoot.folders[i],
      });
    }
  }

  return { inserted, skipped };
}

async function main() {
  const userId = await resolveOwnerUserId();
  if (!userId) {
    console.error(
      "No user found in Neon PostgreSQL. Sign in once at /auth/sign-in, then re-run `npm run db:seed:syllabus`."
    );
    process.exit(1);
  }

  console.log(`Seeding BD Govt IT & Non-Departmental Syllabus for user ${userId}...`);
  const { inserted, skipped } = await seedGovtItSyllabusForUser(userId);
  console.log(
    `Done! Inserted ${inserted} new folders/topics (${skipped} already existed — untouched).`
  );
  process.exit(0);
}

main().catch((err) => {
  console.error("Syllabus seed failed:", err);
  process.exit(1);
});
