# Al-Muflih • Phase 1 Blueprint & Session Handoff (v2 — Node 26 & Postgres 18)

> **Status:** `BUILT & PACKAGED (Clean Zero-Conflict Stack) — Ready for Local Test & Vercel Deploy`
> **Last Updated:** 2026-12-02
> **Project Goal:** Personal, always-online, $0/month full-stack Ibadah + Competitive Exam & Skill Preparation dashboard (`Bangla`, `English`, `GK`, `Departmental / DLD`, `Petrobangla Exam`, `DU Exam`).
> **Session Continuity:** Import your GitHub repo OR upload `phase1.md` in a new chat and say: *"Continue from phase1.md — build Phase 2 patch zip."*

---

## 1. Locked Architecture & Updated Versions ($0/month)
* **Runtime:** Node.js `v26.x` LTS + npm 12 (`"allowScripts": { "esbuild": true }`), Git `2.56+`, Neon PostgreSQL **18** (`aws-ap-southeast-1` Singapore).
* **Mode:** Single-user personal app (`OWNER_EMAIL` allowlist), always online, mobile Home Screen installable via `public/manifest.json`.
* **Scale-Ready Rule:** Every table has an indexed `user_id` column referencing `user.id`. Clearing `OWNER_EMAIL` enables multi-user SaaS without rewriting the schema.
* **Dynamic Computation Rule:** NEVER store hardcoded completion % on parent syllabus nodes or exams. Always compute dynamically from leaf nodes via Drizzle/SQL.
* **Clean Updated Stack (Phase 1):**
  * **Framework:** `next@^16.4.6` (App Router, TypeScript `^5.9.3`, `src/`, `src/proxy.ts`) + `react@^19.2.0` + `tailwindcss@^4.1.14`
  * **Database & ORM:** `drizzle-orm@^0.45.4` + `@neondatabase/serverless@^1.0.2` + `drizzle-kit@^0.31.11` (Postgres 18 compatible)
  * **Authentication:** Official **`better-auth@^1.7.29`** (stable, zero beta peer-dependency conflicts, zero `@react-email` deprecation bloat) stored directly in Neon Postgres 18 via `drizzleAdapter` + `nextCookies()` plugin + custom ShobdoAI-styled `AuthForm.tsx`.
  * **Linting & Validation:** `eslint@^10.0.0` + `eslint-config-next@^16.4.6` + `zod@^4.1.12`
  * **Media Storage (Phase 3):** Neon Object Storage (5 GB free S3-compatible bucket via `@aws-sdk/client-s3` + client-side `browser-image-compression`; store only `storage_key` in Postgres)
  * **Hosting:** Vercel Hobby Free Tier

---

## 2. Locked Visual Design System ("ShobdoAI Minimalist White")
* **Style:** Swiss-editorial / crisp minimal white light theme with bold `#111111` ink borders, emerald `#16A34A` primary accents, emerald offset featured shadows (`6px 6px 0px #16A34A`), and yellow `#FACC15` highlight stickers.
* **Palette:** Canvas `#FBFBF8`, Surfaces `#FFFFFF`, Ink `#111111`, Muted `#52525B`, Grid `#E4E4DF`, Emerald `#16A34A` (hover `#15803D`, soft `#ECFDF3`), Yellow `#FACC15`, Top Strip `4px solid #16A34A`.
* **Typography:** `Plus Jakarta Sans` (English), `Hind Siliguri` (Bangla), `JetBrains Mono` (numbers/metrics/tags), `Amiri` (Arabic).
* **Light-Mode Heatmap Ramp (Phase 4):** `#F1F2EE` -> `#BBF7D0` -> `#4ADE80` -> `#16A34A` -> `#14532D`.

---

## 3. Complete Database Schema (`src/db/schema.ts` — 19 Tables Total)
* **Better Auth Core (4 tables):** `user`, `session`, `account`, `verification` (+ Drizzle `userRelations`, `sessionRelations`, `accountRelations`).
* **Al-Muflih App (15 tables):**
  1. `user_settings`
  2. `daily_ibadah_logs`
  3. `quran_logs`
  4. `dua_vault`
  5. `syllabus_nodes` (Hybrid `parent_id` + materialized `path` + `depth` + `sort_order`)
  6. `pomodoro_sessions`
  7. `mistake_entries` (`storage_key` only for S3/R2 portability)
  8. `fsrs_cards` (1:1 `ts-fsrs` fields)
  9. `exams`
  10. `exam_topics` (M:N join with optional `weight`)
  11. `exam_mock_scores`
  12. `salah_time_blocks`
  13. `weekly_muhasabah`
  14. `daily_activity_scores` (Atomic daily points ledger for instant heatmap filtering)
  15. `resources` (Placeholder ready for Phase 5 spec)

---

## 4. Phase 1 Env Variables Required (Only 3!)
* `DATABASE_URL` — Neon PostgreSQL 18 pooled URL
* `BETTER_AUTH_SECRET` — 32+ char random secret
* `OWNER_EMAIL` — Single-owner email allowlist
* `BETTER_AUTH_URL` — Optional (`http://localhost:3000` locally, auto-uses `VERCEL_URL` on Vercel)

---

## 5. Verification Checklist Before Phase 2
- [ ] `npm install` finishes cleanly with zero `ERESOLVE` or `@react-email` warnings.
- [ ] `.env.local` has all 3 keys filled.
- [ ] `npm run db:push` creates all 19 tables in Neon Postgres 18 (`/api/health` shows `"schemaReady": true`).
- [ ] Sign Up / Sign In works at `/auth/sign-up` and opens `/dashboard`.
- [ ] 1-Click Starter Data button loads 9 syllabus nodes, 2 exams (Petrobangla, DU), and 2 Duas.
- [ ] `/settings` updates `user_settings` in Neon Postgres 18 and persists after refresh.
- [ ] `npm run typecheck && npm run lint && npm run build` pass cleanly.

---

## 6. Next Phase Plan — Phase 2 (Safe Patch ZIP — Never Touches `.env.local`)
* Monthly-cached AlAdhan prayer service (Dhaka, Hanafi, Karachi, Hijri date, auto `Lastthird` Tahajjud countdown + live "Focus window until next Salah").
* Full `/ibadah` page: 5 Wakt quick-status selector, Sunnah Rawatib/Witr/Duha + Qada counter, Tahajjud bonus toggle, Daily Surahs, 60fps debounced Istighfar & Durood counters.
* In-app Quran.com reader (Arabic + Bangla Taisirul Quran + English Saheeh Intl) with bookmark & 1-line daily reflection.
* Hijri auto-prompts (Jumu'ah, Ayyam al-Beed, Mon/Thu fasting, Ramadan Mode), 1-tap Low-Energy Mode, Personal Dua Vault CRUD, and atomic `daily_activity_scores` updates.
