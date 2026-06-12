# ED Command Center

A custom dashboard for the Executive Director of a small nonprofit. Tracks the
fundraising pipeline, grants (with both application and reporting deadlines),
contacts, gifts, tasks, and the few numbers an ED watches, and turns the records
you already keep into a "needs your attention" list. Built from
`executive_director_dashboard_blueprint.md`.

This is **Phase 1**. It runs entirely on local seed data so the team can use it
immediately, with no account. When you are ready, connect Supabase and the same
UI runs on a real shared database.

---

## Run it

```bash
cd ed-dashboard
npm install
npm run dev
```

Open http://localhost:5173 and pick any demo user on the login screen. The three
demo users show the three roles (admin, member, viewer).

Other commands:

- `npm run build` — production build into `dist/`.
- `npm run preview` — serve the production build.
- `npm run typecheck` — TypeScript check, no output.

---

## How the data works (read this first)

- **Where data lives now.** Everything is held in the browser's localStorage,
  seeded from `src/data/seed.ts` on first load. Refreshing keeps your changes.
  "Export all data" in the sidebar downloads the whole database as JSON.
- **Reset.** To wipe back to the seed, clear the site's localStorage (or call
  `resetToSeed()` from `src/data/store.ts`).
- **Inputs vs derived.** Raw facts are stored. Everything calculated (cash
  runway, raised year to date, pipeline value, weighted forecast, grant win
  rate, relationship warmth, the followup list) is computed live in
  `src/lib/derive.ts` and never saved. Change an input, every dependent number
  moves. This is the blueprint's "never store a number you can calculate" rule.
- **Followups are derived, not a list.** The "needs your attention" panel is a
  set of rules over timestamps and statuses, recomputed on every load. Acting on
  an item changes the underlying fact, so the item disappears on its own.

---

## What changed from the blueprint, and why

A few deliberate deviations, all confirmed before building:

1. **Added a `gifts` table.** The blueprint derived "raised year to date" and the
   lapsing-donor rule from "logged gifts" but had no table to hold them. Gifts
   now have an amount, date, campaign, and acknowledgment flag, and both
   features derive from real data.
2. **One pipeline, not three.** The blueprint modeled stage on organizations, on
   grants, and in a separate config. The board now tracks **grant
   opportunities** (a row in `grants`) through stages defined in `stage_config`,
   which also carry the probability used for the weighted forecast. Funder
   relationship health is a separate, derived "warmth" signal. This removes the
   double source of truth.
3. **Email is log-only in Phase 1.** Sending through Resend (domain setup, SPF /
   DKIM / DMARC, queue, open tracking) is deferred to Phase 3 as the blueprint
   sequences it. Phase 1 captures what was sent.
4. **Google sign-in is the primary login**, magic link the fallback (a small
   nonprofit is almost certainly on Google Workspace).
5. **Seed data ships in Phase 1**, not Phase 4, so the dashboard is demonstrable
   from the first run.

---

## Architecture

```
src/
  data/
    types.ts      The data model (mirrors the SQL schema)
    seed.ts       Fictional nonprofit fixtures (Riverbend Youth Arts)
    store.ts      Local store: reads, mutations, side effects, audit log
  lib/
    derive.ts     Every calculated number and the followup rules
    format.ts     Money, dates, names
    supabase.ts   Client, created only when credentials are present
  auth/
    AuthContext   Local sign-in mirroring the real Google / magic-link flow
  components/     Layout, QuickAdd, Login, shared UI
  pages/          CommandCenter, Pipeline, Grants, Contacts
supabase/
  migrations/
    0001_init.sql Full Postgres schema with RLS, triggers, and config seed
```

The store exposes one set of functions (`addContact`, `logInteraction`,
`moveGrantStage`, ...). The side effects the blueprint asks for live here: logging
an outbound touch stamps the contact's `last_contacted_at`, an open action item
mirrors into a task, every write hits the audit log. The Supabase version mirrors
the same rules (the SQL has the trigger for the last-contacted stamp already).

---

## Going live on Supabase (Phase 1 → real backend)

1. Create a Supabase project.
2. In the SQL editor, run `supabase/migrations/0001_init.sql`. It creates every
   table, turns on row level security, adds the triggers, and seeds the stage and
   cadence config.
3. Add your team to `auth.users` (Supabase Auth) and create a matching row in
   `profiles` with each person's `role`.
4. Copy `.env.example` to `.env.local`, set `VITE_DATA_SOURCE=supabase` and the
   project URL and anon key.
5. Build the Supabase-backed data layer behind the same interface the local store
   exposes, then swap `useDb`/mutations to it. The UI does not change.

**Before the app becomes the team's system of record:** move off the Supabase
free tier (it pauses after a week idle and has no automatic backups), and
schedule a database export to storage you own.

---

## Roles

| Role | Can |
|---|---|
| viewer | Read everything. No editing. (Good for a board member.) |
| member | Edit shared records, log interactions, move pipeline, send (later). |
| admin | Everything, plus manage users and config, and hard delete. |

Deleting is soft by default (records are marked inactive). Permanent deletion is
an admin action.

---

## Owner and backup

Fill these in and keep them current (the build should never live in one head):

- **Primary owner:** _name / email_
- **Backup:** _name / email_
- **Services:** Vercel (hosting), Supabase (database + auth), Resend (email,
  Phase 3). Account owner: _name_.

To make a change, hand Claude Code a plain request describing what you want. The
blueprint and this runbook live in the repo, so it has the context.

---

## Roadmap status

- **Phase 1 (this build):** auth, organizations / contacts / grants / gifts,
  quick add, drag-and-drop pipeline board, contact directory, grant tracker with
  both deadlines, command center, derived followups, KPI tiles, goals, activity
  feed, audit log, JSON export. ✅
- **Phase 2:** interactions history UI, task views, board center, compliance
  calendar, the nightly reminder job, daily and weekly digests.
- **Phase 3:** Resend sending with draft-and-approve and open tracking, KPI admin
  screen, reporting dashboard, one-click board report, AI assists.
- **Phase 4:** Slack alerts, per-user notification prefs, duplicate merge,
  recurring cycles, snooze / escalation, monitoring, staging.
