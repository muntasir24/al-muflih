# Al-Muflih • Easy Setup Guide (Node 26 + Neon Postgres 18 + Free Deploy)

Everything runs **$0/month free** (no credit card needed) and uses the latest stable versions:
- **Node.js 26 LTS** + **Next.js 16.4** + **React 19.2** + **Tailwind CSS v4**
- **Neon PostgreSQL 18** + **Drizzle ORM 0.45** (`drizzle-kit 0.31.11` with Postgres 18 fix)
- **Better Auth 1.7.29** (stable, stored directly in your Neon Postgres 18 DB — only **3 keys** needed!)
- **ESLint 10** + **TypeScript 5.9**

---

## Step 1: Clean Fresh Folder & Install

If you already unzipped the previous version into `D:\al-muflih`, delete that old folder first (so old `node_modules` and `package-lock.json` don't linger), then extract **`al-muflih-phase1-v2.zip`** to `D:\al-muflih`.

Open `D:\al-muflih` in **VS Code**, open PowerShell terminal (`` Ctrl + ` ``), and run:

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

**Example:**
```text
postgresql://neondb_owner:npg_AbCd1234EfGh@ep-quiet-hill-a1b2-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require
```

> **Note:** You do **NOT** need to enable Neon Managed Auth anymore! Better Auth runs directly inside your Neon Postgres 18 database (cleaner, zero beta peer conflicts, zero extra domains to configure).

---

## Step 3: Fill Only 3 Keys in `.env.local`

1. Generate your secret key in PowerShell:
   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```
   **Example output:** `k9X2mP8qR5vW1zA4cE7gJ0nM3pS6uY9bD2fH5jK8lN0=`

2. Open **`.env.local`** in VS Code and fill these **3 lines** *(keep the quotes)*:

```env
DATABASE_URL="postgresql://neondb_owner:npg_AbCd1234EfGh@ep-quiet-hill-a1b2-pooler.ap-southeast-1.aws.neon.tech/neondb?sslmode=require"
BETTER_AUTH_SECRET="k9X2mP8qR5vW1zA4cE7gJ0nM3pS6uY9bD2fH5jK8lN0="
OWNER_EMAIL="rahim.dev@gmail.com"
BETTER_AUTH_URL="http://localhost:3000"
```

---

## Step 4: Push All 19 Tables to Neon Postgres 18

Run:
```powershell
npm run db:push
```

**Success output:**
```text
[✓] Pulling schema from database...
[✓] Changes applied
```

This creates the 4 Better Auth tables (`user`, `session`, `account`, `verification`) + all 15 Al-Muflih tables in Neon Postgres 18!

---

## Step 5: Run Locally & Verify Everything

```powershell
npm run dev
```

Open **http://localhost:3000**:
1. Check the crisp minimal white homepage (no yellow setup banner means all 3 keys are valid).
2. Click **Create Owner Account** -> sign up with your exact `OWNER_EMAIL` + password (8+ chars).
3. On `/dashboard`, click the green **`1-Click Load Starter Subjects & Exams`** button -> instantly loads `9` syllabus topics (`Bangla -> Karok`, `English`, `GK`, `Departmental -> DLD -> Sequential Circuits / Flip-Flops`), `2` exams (`Petrobangla Exam`, `DU Exam`), and `2` Duas.
4. Click **`Preferences (HANAFI)`** -> save a change -> refresh to verify live Neon Postgres 18 persistence.
5. Open **http://localhost:3000/api/health** -> confirm `"database": "connected"` and `"schemaReady": true`.
6. Stop server (`Ctrl + C`) and verify clean production build:
   ```powershell
   npm run typecheck
   npm run lint
   npm run build
   ```

---

## Step 6: Push to Private GitHub Repo & Deploy Free on Vercel

```powershell
git init
git status
# Verify .env.local is NOT listed!
git add .
git commit -m "Phase 1: Al-Muflih foundation (Node 26, Neon PG 18, Better Auth 1.7)"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/al-muflih.git
git push -u origin main
```

Then on **https://vercel.com**:
1. **Add New -> Project** -> import `al-muflih`.
2. Add these 3 Environment Variables (Vercel automatically sets `VERCEL_URL`, or you can also set `BETTER_AUTH_URL` to your final `https://your-app.vercel.app` URL after first deploy):
   - `DATABASE_URL`
   - `BETTER_AUTH_SECRET`
   - `OWNER_EMAIL`
3. Click **Deploy** — you are live online at **$0/month**!
