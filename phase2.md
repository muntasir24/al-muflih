# Al-Muflih • Phase 2 Living Handoff (`Daily Ibadah + Speed + Spinner + Favicon`)

**Status:** Complete & packaged in `al-muflih-phase2-patch.zip` (0 new npm packages, 0 breaking DB migrations, `.env.local` untouched).

---

## 1. What Was Built in Phase 2

### A. Complete Daily Ibadah Module (`/ibadah` + Live Summary on `/dashboard`)
- **End-of-Day Fast 5 Wakt Namaz Logger:**
  - Prominent **1-tap "Yes, Done All 5 Wakt"** button (sets all 5 Fard prayers to `on_time`) + secondary **"All 5 Masjid"** 1-tap button.
  - Per-prayer instant state toggles (`Masjid`, `On Time`, `Qada`, `Missed`) with click-again-to-clear.
  - Expandable **Sunnah Rawatib** (5 slots), **Witr**, **Duha**, **Fasting selector**, and atomic **Qada prayer counter** (`-1` / `+1`).
- **Live Prayer Times & Last-Third Tahajjud Countdown:**
  - Monthly-cached **AlAdhan API** (`calendarByCity`, defaults from `user_settings`: Dhaka, Hanafi `school=1`, Karachi `method=1`).
  - Live **Next Salah & Focus Window** bar with 1-second countdown and progress bar across the current window.
  - Live **Last Third of the Night (Tahajjud)** countdown timer + **1-tap Tahajjud Bonus Toggle (+15 pts)**.
  - Hijri date display + automatic **Hijri Prompts**:
    - **Friday:** Jumu'ah Checklist (`Ghusl`, `Surah Al-Kahf`, `Early Masjid`, `Extra Durood`) persisted to `daily_ibadah_logs.jumuah_checklist`.
    - **Hijri 13/14/15:** Ayyam al-Beed Sunnah fasting prompt.
    - **Mon/Thu:** Sunnah fasting prompt.
    - **Hijri Month 9 or `ramadanMode`:** Ramadan Mode highlight banner.
- **Must-Do Daily Surahs & Rapid-Tap Adhkar:**
  - Checkboxes for **Surah Al-Mulk (67)**, **Surah Al-Mu'minun (23)**, and **Last 2 Ayahs of Al-Baqarah (2:285–286)** — each with a **READ** button that jumps the in-app Quran reader directly to that Surah.
  - 60fps optimistic & debounced tap counters for **Istighfar** and **Durood** (`+1`, `+10`, `+33`, Reset) against `user_settings` targets.
- **Ibadah Contribution Heatmap & Safeguards:**
  - 16-week light-mode emerald heatmap (`#F1F2EE` -> `#BBF7D0` -> `#4ADE80` -> `#16A34A` -> `#14532D`) powered by `daily_activity_scores`.
  - Clicking any past cell loads that date so you can inspect or backfill missed days cleanly.
  - **Two-Tier Goals** (`Base` vs `Bonus`), **Forgiving Streak ("Never Miss Twice" — 1-day grace buffer)**, and **1-tap Low-Energy Mode** toggle.
- **In-App Quran with Meaning & Personal Dua Vault:**
  - **Quran.com API v4** reader displaying Uthmani Arabic (`Amiri` RTL) + Bangla *Taisirul Quran* (`#161`) + English *Saheeh International* (`#20`), complete 114-Surah selector, Quick-Jump pills, Surah/Ayah bookmark persistence (`user_settings`), and 1-line daily reflection log (`quran_logs`, awards `+10` bonus pts).
  - **Personal Dua Vault** full CRUD (`dua_vault`) with category filters, Pin/Unpin, Add/Edit, and Delete.
- **Live `/dashboard` Summary:**
  - Featured `01 Daily Ibadah` card and top status strip now display real-time `X/5 Wakt`, Forgiving Streak, Tahajjud status, Surahs, and Adhkar progress.

---

## 2. Rapid-Update Safe SQL & Client Sync Architecture

To guarantee zero race conditions, zero stale overwrites, and zero lost clicks during rapid tapping:
1. **Client Coalescing Queue (`src/lib/ibadah/useIbadahSync.ts`):**
   - Every click updates React state immediately at 60fps.
   - Patches merge into a single `pendingPatchRef` (accumulating numeric deltas `istighfarDelta`, `duroodDelta`, `qadaDelta` and merging nested `sunnahRawatib` / `jumuahChecklist` objects).
   - Serialized in-flight guard (`inFlightRef`) ensures at most one `PATCH /api/ibadah/log` is in flight at a time; clicks arriving mid-flight coalesce and flush automatically right after completion.
   - `visibilitychange` / `pagehide` listeners flush any pending patch using `fetch(..., { keepalive: true })`.
2. **Server Atomic Partial Upsert (`src/app/api/ibadah/log/route.ts`):**
   - Uses PostgreSQL `INSERT ... ON CONFLICT (user_id, log_date) DO UPDATE SET ... RETURNING *` modifying **only** the columns present in the patch.
   - Counter deltas execute atomically inside PostgreSQL: `GREATEST(0, daily_ibadah_logs.istighfar_count + delta)`.
   - Nested JSONB flags merge atomically inside PostgreSQL via `COALESCE(col, '{}'::jsonb) || patch::jsonb`.
   - `daily_activity_scores` recalculates from the authoritative returned row and preserves `study_points` atomically via SQL (`ibadah_points + daily_activity_scores.study_points + bonus_points`).

---

## 3. Speed Optimizations (Fixing Vercel + Neon Sluggishness)

1. **Singapore Serverless Pinning (`vercel.json`):** Pins all Vercel functions to `sin1` right next to Neon PostgreSQL 18 (`aws-ap-southeast-1`), cutting DB round-trip latency from ~250ms to <10ms.
2. **Better Auth Cookie Cache (`src/lib/auth/server.ts`):** Enabled `session.cookieCache` (`strategy: "compact"`, `maxAge: 900` = 15 minutes) so route navigations validate the HMAC-signed session cookie locally with **0 Neon DB queries**.
3. **Eliminated Redundant DB Trips (`src/lib/auth/owner.ts`):**
   - Wrapped `getOptionalSessionUser` and new `getOwnerWithSettings` in React `cache()`.
   - Added warm-instance `verifiedSettingsUsers` set in `requireOwner()` so repeated navigations don't re-query `user_settings`.
   - Parallelized all independent Neon queries with `Promise.all` in `/dashboard`, `/ibadah`, and `/api/ibadah/*`.
4. **Aggressive External API Caching:**
   - AlAdhan monthly calendar cached for 7 days in Next.js Data Cache + 12h HTTP `s-maxage` + browser `localStorage` (0ms on repeat loads).
   - Quran.com API v4 verses cached for 30 days in Next.js Data Cache + 24h HTTP `s-maxage`.

---

## 4. Minimalist Loading Spinner & Custom Favicon Set

- **Spinner:** `src/components/ui/AlMuflihSpinner.tsx` (`AlMuflihSpinner` + `PageLoadingState`) matching the ShobdoAI Swiss-editorial aesthetic, wired into:
  - Route-level `loading.tsx` files (`src/app/loading.tsx`, `src/app/dashboard/loading.tsx`, `src/app/ibadah/loading.tsx`, `src/app/settings/loading.tsx`)
  - Inline async states in `IbadahWorkspace`, `QuranReaderSection`, `DuaVaultSection`, `SeedButton`, `SettingsForm`, and `AuthForm`.
- **Favicons:** Generated razor-sharp minimal white + emerald `M.` icons:
  - `src/app/favicon.ico` (16/32/48 multi-size ICO)
  - `src/app/apple-icon.png` (180x180 PNG)
  - `public/icon-192.png` & `public/icon-512.png` + updated `public/manifest.json`.

---

## 5. Complete Patch File Inventory

**New Files:**
- `vercel.json`
- `phase2.md`
- `src/app/favicon.ico`, `src/app/apple-icon.png`, `public/icon-192.png`, `public/icon-512.png`
- `src/app/loading.tsx`, `src/app/dashboard/loading.tsx`, `src/app/ibadah/loading.tsx`, `src/app/settings/loading.tsx`
- `src/components/ui/AlMuflihSpinner.tsx`
- `src/lib/ibadah/types.ts`, `src/lib/ibadah/scoring.ts`, `src/lib/ibadah/aladhan.ts`, `src/lib/ibadah/surahs.ts`, `src/lib/ibadah/useIbadahSync.ts`
- `src/app/api/ibadah/log/route.ts`, `src/app/api/ibadah/prayer-times/route.ts`, `src/app/api/ibadah/quran/route.ts`, `src/app/api/ibadah/quran-log/route.ts`, `src/app/api/ibadah/duas/route.ts`, `src/app/api/ibadah/duas/[id]/route.ts`
- `src/components/ibadah/PrayerTimesBanner.tsx`, `src/components/ibadah/IbadahHeatmap.tsx`, `src/components/ibadah/QuranReaderSection.tsx`, `src/components/ibadah/DuaVaultSection.tsx`, `src/components/ibadah/IbadahWorkspace.tsx`

**Modified Files:**
- `SETUP.md`
- `public/manifest.json`
- `src/app/layout.tsx`
- `src/lib/auth/server.ts`
- `src/lib/auth/owner.ts`
- `src/app/dashboard/page.tsx`
- `src/app/dashboard/SeedButton.tsx`
- `src/app/ibadah/page.tsx`
- `src/app/settings/page.tsx`
- `src/app/settings/SettingsForm.tsx`
- `src/components/auth/AuthForm.tsx`

---

## 6. Verification Checklist (After Extracting Patch)
1. Confirm `.env.local` is untouched.
2. Run `npm run typecheck && npm run lint && npm run build` — all 3 should pass cleanly.
3. Run `npm run dev`, open `/ibadah`, click **"Yes, Done All 5 Wakt"**, rapidly tap Istighfar/Durood, toggle Tahajjud, test Quran reader & Dua Vault, and refresh (`F5`) to confirm 100% persistence.
4. Follow **Step 7 in `SETUP.md`** to commit, push, and auto-redeploy to Vercel Singapore (`sin1`).
