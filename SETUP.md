# Al-Muflih • Easy Setup & Redeploy Guide (Node 26 + Neon Postgres 18 + Free Deploy)

Everything runs **$0/month free** (no credit card needed) and uses the latest stable versions:
- **Node.js 26 LTS** + **Next.js 16.4** + **React 19.2** + **Tailwind CSS v4**
- **Neon PostgreSQL 18** (`aws-ap-southeast-1`, Singapore) + **Drizzle ORM 0.45** (`drizzle-kit 0.31.11`)
- **Better Auth 1.7.29** (with `session.cookieCache` enabled for instant route transitions)
- **Vercel Hobby** (pinned to Singapore `sin1` via `vercel.json` right next to Neon!)
- **ESLint 10** + **TypeScript 5.9**

---

## Step 1: Clean Fresh Folder & Install (First-Time Setup)

Extract the project to `D:\al-muflih`, open it in **VS Code**, open PowerShell terminal (`` Ctrl + ` ``), and run:

```powershell
npm install
```

*(If npm 12 asks about any remaining install script, simply run `npm install-scripts approve esbuild`.)*

---

## Step 2: Get Your Free Neon PostgreSQL 18 URL

1. Go to **https://console.neon.tech** and open your free project (Region: **AWS Singapore `aws-ap-southeast-1`**, **Postgres 18**).
2. Click **Connect**.
3. Turn **Connection pooling ON** (URL has `-pooler` in it).
4. Copy the connection string.

---

## Step 3: Fill Only 3 Keys in `.env.local`

1. Generate your secret key in PowerShell:
   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

2. Open **`.env.local`** in VS Code and fill these **3 lines** *(keep the quotes)*:

```env
DATABASE_URL="postgresql://neondb_owner:...@ep-...-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
BETTER_AUTH_SECRET="your-generated-32-byte-base64-secret"
OWNER_EMAIL="your-email@gmail.com"
BETTER_AUTH_URL="http://localhost:3000"
```

> **CRITICAL:** Never commit `.env.local` to GitHub, and never let a Patch ZIP overwrite your local `.env.local`.

---

## Step 4: Push All 20 Active Tables to Neon Postgres 18 (Phase 3)

```powershell
npm run db:push
```

---

## Step 5: Run Locally & Verify

```powershell
npm run dev
```

Open **http://localhost:3000** and test sign-in, `/dashboard`, `/ibadah`, `/settings`, and `/api/health`.

---

## Step 6: Initial Push to GitHub & First Deploy on Vercel

```powershell
git init
git status
# Verify .env.local is NOT listed!
git add .
git commit -m "Phase 1: Al-Muflih foundation"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/al-muflih.git
git push -u origin main
```

On **https://vercel.com**, import your repo, add `DATABASE_URL`, `BETTER_AUTH_SECRET`, `OWNER_EMAIL` (and optionally `BETTER_AUTH_URL="https://your-app.vercel.app"`), and click **Deploy**.

---

## Step 7: To-Do Before Deployment After Adding a Feature & How to Redeploy

Whenever you extract a new Phase Patch ZIP (like `al-muflih-phase2-patch.zip`) or add your own feature, follow this exact checklist before redeploying:

### 1. Apply the Patch Safely (Never Touch `.env.local`)
- Extract the Patch ZIP directly into your repo root (`D:\al-muflih`) and choose **Replace existing files**.
- Confirm `.env.local` is still intact and untouched.

### 2. Install New Packages (Only if `package.json` Changed)
```powershell
npm install
```
*(Phases 2 & 3 add **zero** new npm packages, so `npm install` is optional.)*

### 3. Push Database Schema Changes (Only if `src/db/schema.ts` Changed)
```powershell
npm run db:push
```
*(**Required for Phase 3 v1:** adds `syllabus_chunks`, `syllabus_html_files`, `daily_study_tasks`, `target_count`/`target_unit`, `study_scoring_rules`, and `math`/`academic` subject codes — run `npm run db:push` before `npm run dev`!)*

### 4. Local Pre-Deploy Verification Gate (Run ALL 3 Commands!)
```powershell
npm run typecheck
npm run lint
npm run build
```
- **All 3 must exit with 0 errors** before pushing to GitHub.
- Then do a quick local smoke test:
  ```powershell
  npm run dev
  ```
  - Visit `/dashboard`, `/ibadah`, `/settings`, and check browser DevTools Console + Network tab for zero 500 errors.
  - Stop the dev server (`Ctrl + C`).

### 5. Security Check & Git Push (Triggers Automatic Vercel Redeploy)
```powershell
# 1. Double-check modified files — make sure .env.local is NEVER listed!
git status

# 2. Stage all new & modified files
git add .

# 3. Commit with a clear phase/feature message
git commit -m "Phase 2: Daily Ibadah, speed optimization (sin1 + cookieCache), spinner & favicons"

# 4. Push to GitHub (Vercel automatically detects the push and redeploys!)
git push origin main
```

### 6. Post-Deploy Smoke Test on Live Vercel URL
1. Open your **Vercel Dashboard -> Deployments** and wait ~45–60s for the status to turn **Ready**.
2. Confirm in Vercel Deployment **Functions** tab that functions are running in **Singapore (`sin1`)**.
3. Hard-refresh your live site (`Ctrl + Shift + R`) to load the new favicon & manifest.
4. Test `/ibadah`:
   - Click **"Yes, Done All 5 Wakt"** and rapidly tap **Istighfar (+1 / +10)** 10+ times.
   - Refresh the page (`F5`) — confirm every single tap persisted accurately in Neon PostgreSQL 18!
   - Test navigating between `/dashboard` -> `/ibadah` -> `/settings` — confirm route transitions feel snappy with the new `cookieCache` + `sin1` region pinning and crisp loading spinner.

### Optional: Manual Redeploy Without a Git Push
If you ever update an Environment Variable in Vercel (e.g., `BETTER_AUTH_URL`) and want to redeploy immediately:
1. Go to **Vercel -> Project -> Deployments**.
2. Click the **`...`** menu on the latest deployment -> **Redeploy** (leave "Use existing Build Cache" unchecked if you changed env vars or icons).

---

## Step 8: Set Up & Work on Another PC (Switch Machines Anytime)

Because your code lives on **GitHub** and your live database lives on **Neon PostgreSQL 18**, you can work on Al-Muflih from any other PC in ~3 minutes:

### 1. Install Prerequisites on the New PC
- **Node.js 26 LTS** (`node -v` should show `v26.x`) — https://nodejs.org
- **Git** (`git --version`) — https://git-scm.com
- **VS Code** — https://code.visualstudio.com

### 2. Clone the Repository & Install Dependencies
Open PowerShell on the new PC and run:

```powershell
git clone https://github.com/muntasir24/al-muflih.git
cd al-muflih
npm install
```

*(If npm 12 prompts for `esbuild`, run `npm install-scripts approve esbuild`.)*

### 3. Recreate `.env.local` on the New PC
`.env.local` is intentionally ignored by Git so your secrets never leak to GitHub. Create it on the new PC from `.env.example`:

```powershell
Copy-Item .env.example .env.local
```

Open `.env.local` in VS Code and paste your **exact existing values** from **Vercel Dashboard -> Project -> Settings -> Environment Variables** (or your password manager):

```env
DATABASE_URL="postgresql://neondb_owner:...@ep-...-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
BETTER_AUTH_SECRET="your-exact-existing-secret-from-vercel"
OWNER_EMAIL="your-email@gmail.com"
BETTER_AUTH_URL="http://localhost:3000"
```

> **Important Notes:**
> - **Reuse the exact same `BETTER_AUTH_SECRET`** (do not generate a new one).
> - **Always set `BETTER_AUTH_URL="http://localhost:3000"`** in `.env.local` on every dev PC (keep your production `https://...vercel.app` URL only in Vercel Environment Variables).
> - **You do NOT need to run `npm run db:push` or `npm run db:seed` again** — all 19 tables and your live data are already in Neon PostgreSQL 18!

### 4. Start Developing Immediately
```powershell
npm run dev
```
Open **http://localhost:3000** and sign in with your existing `OWNER_EMAIL` and password.

### 5. Daily Multi-PC Sync Rule (Avoid Merge Conflicts)
- **Before starting work on ANY PC**, always pull the latest code first:
  ```powershell
  git pull origin main
  ```
  *(If `package.json` changed since your last pull, run `npm install`.)*
- **When finished working**, verify and push so your other PC and Vercel stay in sync:
  ```powershell
  npm run typecheck
  npm run lint
  npm run build
  git status
  git add .
  git commit -m "Describe your change"
  git push origin main
  ```
