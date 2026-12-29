# Kaizen Nine

A 9×9 Mandala Chart goal planner: one big goal, 8 areas, 64 small actions. Plan it, print it for your wall, and track your progress week by week.

## Features

- **Mandala chart editor**: type straight into the 9×9 grid ("Fill in" mode). On phones you tap an area to zoom into its 3×3 grid.
- **Three reflection questions** for every goal: *How will I know I have done it? Why do I want it? What do I already have that helps?* Areas can have their own "done when" and "why" too.
- **Tasks and habits**: one-time tasks have a status (to do, doing, done, paused). Repeating habits have a weekly target with day-by-day check-ins.
- **Progress**: percentages per goal and per area, plus lists of overdue, upcoming, in-progress and behind-this-week items.
- **Weekly review**: a guided 5-minute review with a summary of the week.
- **History**: snapshots are saved monthly, after each weekly review, or whenever you choose, and you can view or restore any of them.
- **Print / PDF**: US Letter, A4, Tabloid or A3, as a clean wall chart or with tick boxes, optionally showing what's done and your "why".
- **Templates**: health, business launch, career and finances (loaded from Supabase when configured).
- **On-device first**: works without an account and offline (installable as an app). Optional free sign-in adds backup, syncing across devices, and read-only share links.
- **Backup file** export and import.

## Tech

React + TypeScript + Vite, Tailwind CSS v4, Dexie (IndexedDB) for on-device storage, Supabase for optional auth, sync and sharing, and vite-plugin-pwa for offline use and installing as an app.

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:5173. Without Supabase settings the app runs fully on-device.

## Turn on cloud backup, sync and sharing (free Supabase tier)

1. Create a project at [supabase.com](https://supabase.com) (the free plan is enough to start).
2. In **SQL Editor**, run `supabase/schema.sql`.
3. Load the starter templates: run `npm run seed:templates`, then run the generated `supabase/seed-templates.sql` in the SQL Editor. To add or edit templates later, change `src/data/templates.json` and repeat, or edit the `templates` table directly.
4. In **Authentication → URL Configuration**, set the Site URL to your live address (e.g. `https://kaizen-nine.vercel.app`) and add `http://localhost:5173/**` to Redirect URLs.
5. Copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from **Project Settings → API**.

Sign-in uses email magic links (no passwords). Supabase's built-in email sender is rate-limited, so before launching to many people, add your own SMTP provider (e.g. Resend) under **Authentication → Emails**.

## Deploy (free)

**Vercel** (recommended): push this folder to GitHub, import it at [vercel.com/new](https://vercel.com/new), add the two `VITE_SUPABASE_*` environment variables, and deploy. `vercel.json` already handles page routing.

**Netlify / Cloudflare Pages** also work: build command `npm run build`, output folder `dist`. `public/_redirects` handles routing.

## How sync works

All data lives in IndexedDB on the device. When signed in, changed records are pushed to `user_items` a few seconds after each edit, and newer records are pulled back when the app opens or regains focus. If the same record was changed in two places, the most recent change wins. Row-level security means each user can only read and write their own rows. Shared charts are copied to `shared_charts`, which anyone with the link can read.
