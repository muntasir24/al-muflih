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

## Step 4: Push All 19 Tables to Neon Postgres 18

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
*(Phase 2 adds **zero** new npm packages, so `npm install` is optional for Phase 2.)*

### 3. Push Database Schema Changes (Only if `src/db/schema.ts` Changed)
```powershell
npm run db:push
```
*(Phase 2 uses the 19 tables already deployed in Phase 1 — no schema migration needed!)*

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
