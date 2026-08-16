# Ryland Family Dashboard — Spec

## 1. Overview

A private, two-user web app for tracking household finances (expenditures, recurring bills) and shared todo lists. Used by you and your wife only — no public signup, no multi-tenancy beyond the two accounts.

## 2. Goals

- Log and visualize household spending and recurring bills.
- Shared todo lists, usable from desktop and phone.
- Fast to build, cheap to run, low maintenance.

## 3. Non-goals (v1)

- Bank account sync (Plaid etc.) — manual entry only for now.
- Budgeting alerts / notifications (email, push) — deferred to v2.
- Per-category budget caps/targets — v1's "budget" view is net cashflow (income − bills − expenditure), not arbitrary limits.
- More than two user accounts.
- Native mobile app (responsive web only).

## 4. Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js (App Router, TypeScript) |
| Hosting | Vercel |
| Database | Supabase Postgres |
| Auth | Supabase Auth (email + password) |
| Styling | Tailwind CSS + shadcn/ui |
| Charts | Recharts (or Tremor, built on Recharts) |
| Forms/validation | react-hook-form + zod |
| Data fetching / cache | TanStack Query v5 (`src/infrastructure/hooks` + `src/infrastructure/queries`) |

Supabase is provisioned via the Vercel Marketplace integration so env vars sync automatically between the two.

Code conventions (arrow functions, no blank lines in returned JSX, the
TanStack Query hook pattern, zod-validated forms, prefer destructuring) are
documented as an agent skill at `.agents/skills/code-style` rather than
here — that's the up-to-date reference when writing or reviewing app code.

## 5. Auth & Access Model

- Supabase Auth, email + password under the hood. **No public signup route** — the two accounts are seeded directly in Supabase (or via a one-time invite).
- **Sign-in UI uses a username, not email.** Each `household_members` row has a unique `username`; the login form posts `{ username, password }` to a Next.js server action, which uses a service-role Supabase client (bypasses RLS, server-only — `SUPABASE_SERVICE_ROLE_KEY`, never exposed to the browser) to resolve `username → user_id → auth email`, then calls `signInWithPassword` with that email. The real email stays an internal implementation detail — useful for you as admin to do password resets via the Supabase dashboard — but is never shown in the UI.
- Data is **household-shared**, not per-user-isolated: both accounts see the same transactions, bills, and todos. Each row still records `created_by` for attribution (e.g. "who added this").
- Row Level Security policies restrict all tables to authenticated users belonging to the household (simplest: a `household_members` table with exactly two rows; policy checks `auth.uid()` is in it). The username lookup itself happens *before* a session exists, so it necessarily runs through the service-role client rather than RLS.
- Session handling via `@supabase/ssr` in Next.js middleware (`proxy.ts` in Next 16) — unauthenticated requests to any route except `/login` redirect to `/login`.
- **Self-service password reset**: `/forgot-password` takes a username, resolves it the same way as sign-in, and calls Supabase's `resetPasswordForEmail` (a real email is sent via Supabase Auth's built-in mailer). The link routes through `/auth/confirm`, which exchanges the emailed code for a session, then lands on `/reset-password` to set a new password. The reset request always returns the same message regardless of whether the username exists, to avoid leaking valid usernames.

## 6. Data Model (draft)

```sql
-- household_members: allowlist of the two auth.users ids
household_members (
  user_id uuid primary key references auth.users(id),
  display_name text not null,
  username text not null unique -- what's typed at /login
)

categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null check (kind in ('expense','bill')),
  color text
)

income (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id), -- whose income this is; always attributed to one person
  kind text not null check (kind in ('wage','other')),
  label text, -- e.g. "August salary", "Sold old bike", "Freelance invoice"
  amount numeric(10,2) not null, -- kind='wage': gross ANNUAL salary, before tax. kind='other': the literal one-off amount.
  received_on date not null, -- kind='wage': when this rate took effect. kind='other': the actual date.
  created_by uuid references auth.users(id),
  created_at timestamptz default now()
)

transactions (
  id uuid primary key default gen_random_uuid(),
  amount numeric(10,2) not null,
  category_id uuid references categories(id),
  description text,
  occurred_on date not null,
  created_by uuid references auth.users(id),
  created_at timestamptz default now()
)

bills (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  amount numeric(10,2) not null,
  category_id uuid references categories(id),
  due_day int, -- day of month, for recurring monthly bills; 31 means "last day of the month" (see §11)
  frequency text not null check (frequency in ('monthly','yearly','one_off')),
  due_date date, -- used when frequency = 'one_off' or as the yearly anchor date
  last_paid_on date, -- replaces the earlier is_paid boolean draft, see §11
  created_by uuid references auth.users(id)
)

todo_lists (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid references auth.users(id),
  created_at timestamptz default now()
)

todo_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid references todo_lists(id) on delete cascade,
  text text not null,
  is_done boolean default false,
  assigned_to uuid references auth.users(id),
  due_date date,
  created_at timestamptz default now()
)
```

## 7. Features

### 7.1 Dashboard (home)
- Monthly cashflow summary: income vs. bills vs. expenditure, net leftover — this month and trend over last 6–12 months (stacked bar or line).
- Income breakdown: joint/household total, plus per-person split, plus wage vs. other.
- Spend-by-category breakdown (pie or bar).
- Upcoming bills (next 7/30 days), unpaid highlighted.
- Open todo count per list.

### 7.2 Income
- **Wage** entries record gross **annual** salary, before tax (e.g. "Josh — £45,000/yr, effective Jan 2026") — logged once and re-logged only when it changes, not every month. Cashflow always uses each person's most recent wage entry ÷ 12 as their ongoing monthly contribution, independent of whatever year/month is selected on the page.
- **Other** entries are one-off, dated income (a bonus, a sale, freelance income, etc.) and are summed within whichever year/month is selected, same as any normal transaction.
- Either of you can log an entry for either person — data is household-shared, not restricted to "your own" income.
- Every entry is attributed to one person (`user_id`) — no anonymous/unattributed entries.
- View toggle: **joint** (combined household total) vs. **per-person** (your income vs. your wife's, side by side).
- Table view filterable by person / month / year, editable/deletable; wage rows show their £/mo equivalent alongside the raw annual figure.

### 7.3 Expenditures
- Table of transactions, filterable by date range / category.
- Add/edit/delete transaction form.
- Category management (add/edit/archive categories, assign a color).

### 7.4 Bills
- List of recurring + one-off bills with due date and paid status.
- Mark-as-paid toggle (resets next month for recurring bills).
- Simple calendar or list view of due dates.

### 7.5 Todos
- Multiple named lists (e.g. "Groceries", "House projects").
- Add/check off/delete items; optional assignee and due date.
- Real-time-ish sync between the two of you (Supabase Realtime subscription, or simple refetch-on-focus if that's overkill for v1).

### 7.6 Settings
- Manage categories — done, but lives on the Expenditures page
  (`expenditures/category-manager.tsx`) rather than under `/settings`,
  since categories are added/edited in the same flow as logging a
  transaction or bill. `/settings` itself is still a stub.
- Profile (display name) — not yet built; scheduled as part of Polish
  (§10 phase 7) rather than its own phase.

## 8. Architecture

```
Browser (you / wife)
   │  HTTPS
   ▼
Next.js app (Vercel)
   │  Server Components prefetch (SSR) → TanStack Query cache, hydrated
   │  client components read/refetch via src/infrastructure/hooks,
   │  mutate via Server Actions (zod-validated) + cache invalidation
   ▼
Supabase (Postgres + Auth + RLS)
```

No separate backend service — Next.js talks to Supabase directly using the
authenticated user's session (RLS enforces access, not app-level checks
alone).

Reads go through TanStack Query rather than being fetched inline in
components: a Server Component page prefetches with the server Supabase
client and hands off via `HydrationBoundary`, and client components read
(and later refetch/revalidate) through a named hook in
`src/infrastructure/hooks` (`useGetIncome`, `useGetHouseholdMembers`, ...),
backed by a plain fetcher + query key factory in `src/infrastructure/queries`
— organized by the thing they fetch, not by feature, since things like
household members are needed across multiple features. Mutations stay
Server Actions colocated with each feature (e.g. `income/actions.ts`); a
`use<Verb><Thing>` hook wraps the action in `useMutation` and invalidates
the relevant query key on success, instead of `router.refresh()`.

## 9. Deployment

- GitHub repo → Vercel project (auto-deploy on push to `main`, preview deploys on PRs).
- Supabase project provisioned once via Vercel Marketplace; migrations tracked in-repo (`supabase/migrations`) and applied via Supabase CLI.

## 10. Phased Plan

1. **Scaffold** — done. Next.js + Tailwind + shadcn (on Base UI), Supabase
   project, auth wired up (username-based login, forgot/reset password), 2
   accounts seeded.
2. **Income** — done. Schema, zod-validated CRUD via Server Actions,
   per-person/month table view, joint vs. per-person summary, wage logged as
   annual salary with the app computing the ÷12 monthly contribution (§7.2,
   §11). Also established this phase, and expected to carry forward into
   every later phase: the TanStack Query data-fetching pattern
   (`src/infrastructure/{hooks,queries}`, see §8) and the code-style
   skill/lint conventions (`.agents/skills/code-style`).
3. **Expenditures** — done. Schema, zod-validated CRUD via Server Actions,
   table view filterable by date range/category, category breakdown chart,
   category management (add/edit/archive, assign a color — §7.3). Reused
   the household-members query from `src/infrastructure/queries` for
   attribution; added `src/infrastructure/{queries,hooks}` files for
   transactions and categories following the income pattern.
4. **Bills** — done. Schema (`last_paid_on` replaces the draft's `is_paid`
   boolean — see §11), zod-validated CRUD via Server Actions, list view
   sorted by next due date with overdue/due-soon badges, mark-as-paid
   toggle that self-resets on the next calendar month/year for recurring
   bills (§7.4). Reuses the categories query/manager from the Expenditures
   phase; `getCategoryColor`/`CATEGORY_COLOR_PALETTE` moved from
   `expenditures/category-colors.ts` to `src/lib/category-colors.ts` since
   Bills needed it too (§8's "organize by what's shared" rule). Monthly
   bills also support "due on the last day of the month" as a form toggle
   rather than a schema field — see §11.
5. **Todos** — done. No migration needed (`todo_lists`/`todo_items` and RLS
   already existed in `0001_init.sql`); built `infrastructure/queries/{todo-lists,todo-items}.ts`
   + matching `use-get/create/update/delete-*` hooks, `todos/actions.ts`
   (zod-validated), a list-of-lists view (`/todos`) plus a per-list detail
   view (`/todos/[id]`) with add/check-off/delete items, optional assignee
   and due date (§7.5). Sync via Supabase Realtime as decided below.
6. **Dashboard** — done. Net cashflow overview at `/dashboard`, all reads
   via existing queries/hooks (no new ones needed):
   - Stat tiles + a 6-month trend chart (grouped bars + net line) for
     income vs. bills vs. expenditure vs. net, this month.
   - A donut chart ("Income vs. bills vs. expenditure") with a Month/Year
     toggle — Year sums all 12 months via the same period-derived helpers
     (wage × 12, not a historical replay).
   - Income breakdown (joint + per-person, wage vs. other), spend-by-category
     (reuses `expenditures/category-breakdown-chart.tsx`), upcoming bills
     (7/30-day toggle, overdue/due-soon, unpaid highlighted), open todo
     counts per list.
   - The monthly-wage-÷12 + dated-"other" logic was extracted out of
     `income/income-client.tsx` into `income/income-schedule.ts`
     (`monthlyWageByPerson`, `otherIncomeInMonth`) so Income and Dashboard
     compute it identically instead of duplicating it. Likewise
     `bills/bill-schedule.ts` gained `monthlyBillTotal` (a bill's
     calendar-month-attributed amount — monthly bills every month, yearly
     bills in their anchor month, one-offs in their due month) and an
     exported `daysUntil`, both now shared with `bills-client.tsx` — see
     §8's "organize by what's shared" rule.
   - Also delivered in this phase, off the phased list since it's
     cross-cutting rather than a feature: the app icon/PWA manifest (see
     §11).
7. **Polish** (next): mobile responsiveness, dark mode, empty states —
   plus the one remaining piece of §7.6 Settings (category management is
   already covered by the Expenditures page's category manager; only the
   profile/display-name editor is still a stub), folded in here rather
   than given its own phase.
   - **Dark mode**: `next-themes` is already a dependency and
     `globals.css` already has a full `.dark` token set (`@custom-variant
     dark (&:is(.dark *))`) — neither is wired up yet. Needs a
     `ThemeProvider` in `src/components/providers.tsx` and a toggle in the
     header nav, not new tokens.
   - **Mobile responsiveness**: audit pass over the denser table/grid
     views (Income, Bills, Expenditures tables; Dashboard's 4-up stat
     tiles and 3-up breakdown row) at narrow widths.
   - **Empty states**: most pages already handle their own "no rows yet"
     case individually (see e.g. Bills', Income's, Dashboard's chart empty
     messages) — this is a consistency pass over those, plus a true
     fresh-household first-run pass (every page empty at once), not
     building empty-state handling from scratch.
   - **Settings profile editor**: display name update for the signed-in
     household member, per §7.6.

## 11. Decisions

- **Currency**: GBP throughout (`Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' })`).
- **Bill reminders**: no notifications in v1; candidate for v2.
- **Data seed**: starting from zero, no historical import.
- **Budgeting model**: driven by income vs. bills vs. expenditure (net cashflow), not fixed per-category caps.
- **Wage amount**: annual salary, before tax — not a monthly figure. Logged once per rate and re-logged only when it changes; the app divides by 12 for monthly cashflow, using each person's most recent wage entry regardless of the selected filter period. No historical effective-dating in v1 — a wage change doesn't retroactively recompute prior months' totals, the dashboard always reflects the current rate. Either person can also log extra ad-hoc "other" income for a given date (e.g. selling something) on top of the wage entry — that stays a literal, one-off, dated amount.
- **Attribution**: every income row belongs to exactly one person (`user_id not null`) — there's no unattributed row; "joint" is a computed view (sum across both people), not a separate data category.
- **Bill paid status**: `bills.last_paid_on` (a date) replaces the draft schema's `is_paid` boolean (migration `0004_bills_last_paid_on.sql`). "Resets next month for recurring bills" (§7.4) needs to happen without a scheduled job, so paid status is derived at read time from whether `last_paid_on` falls in the bill's current period — same calendar month for `monthly`, same calendar year for `yearly`, and permanent once set for `one_off` — instead of a stored flag an external process would have to flip back.
- **Bill due day, "last day of the month"**: no separate flag or sentinel value — `nextDueDate` in `bills/bill-schedule.ts` already clamps any `due_day` to `min(due_day, daysInMonth)`, so storing `due_day = 31` is mathematically always the month's actual last day (28th/29th/30th/31st as applicable), never an approximation. The "Due on the last day of the month" checkbox in the bill form is purely a friendlier UI over that existing behavior — it just writes 31. Worth knowing before adding anything else that reads `due_day` (e.g. the Dashboard's upcoming-bills view): don't treat 31 as "literally the 31st", treat it through `nextDueDate`/`isPaidThisPeriod` so the last-day semantics carry through.
- **Todos real-time sync**: Supabase Realtime (`postgres_changes` on `todo_lists`/`todo_items`), used purely as a cache-invalidation trigger — on event, invalidate the relevant TanStack Query key and let the normal fetcher refetch, rather than merging the realtime payload into the cache directly (avoids races with optimistic mutations). Keep TanStack Query's refetch-on-focus/reconnect as a fallback for missed socket events. Subscribe narrowly — scoped to the list(s) currently open in the UI, not a global firehose — so connection/message usage tracks what's on-screen and stays well within Supabase's free-tier Realtime limits (200 concurrent connections, 2M messages/month) even well beyond two users.
- **App icon / PWA manifest**: a 16×16 pixel-art heart (black outline, red fill, white shine), rasterized once via a one-off `sharp` script (not committed) into the static, committed assets `src/app/icon.png` (512), `src/app/apple-icon.png` (180, padded), `src/app/favicon.ico` (32, hand-built PNG-in-ICO), and `public/icons/icon-{192,512,512-maskable}.png` — nothing regenerates them at build time, so a redesign means re-running that kind of script and re-committing the output. `src/app/manifest.ts` supplies the Web App Manifest (name, `theme_color` matched to the icon red, `display: "standalone"`). No service worker / offline caching was added — that's a separate, bigger decision (and caching a private finance app on a shared device has its own tradeoffs) — so this covers installability/branding only, not offline support. Required one fix to `src/proxy.ts`: the auth middleware's matcher excluded image extensions but not `.webmanifest`, so unauthenticated manifest fetches were 307-redirected to `/login` (served as HTML, breaking manifest parsing) until `webmanifest` was added to the exclusion pattern.
