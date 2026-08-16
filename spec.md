# Family Dashboard — Spec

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

Supabase is provisioned via the Vercel Marketplace integration so env vars sync automatically between the two.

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
  amount numeric(10,2) not null,
  received_on date not null, -- for wages, typically 1st of the month; for other, the actual date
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
  due_day int, -- day of month, for recurring
  frequency text not null check (frequency in ('monthly','yearly','one_off')),
  due_date date, -- used when frequency = 'one_off' or for the next concrete due date
  is_paid boolean default false,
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
- Log a wage entry per person per month (e.g. "Josh — August 2026 — £X"); either of you can add extra entries for a given month (e.g. a one-off sale, side income) beyond the standard wage.
- Every entry is attributed to one person (`user_id`) — no anonymous/unattributed entries.
- View toggle: **joint** (combined household total) vs. **per-person** (your income vs. your wife's, side by side).
- Table view filterable by person / month / year, editable/deletable.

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
- Manage categories.
- Profile (display name).

## 8. Architecture

```
Browser (you / wife)
   │  HTTPS
   ▼
Next.js app (Vercel)
   │  server actions / route handlers
   ▼
Supabase (Postgres + Auth + RLS)
```

No separate backend service — Next.js server actions talk to Supabase directly using the authenticated user's session (RLS enforces access, not app-level checks alone).

## 9. Deployment

- GitHub repo → Vercel project (auto-deploy on push to `main`, preview deploys on PRs).
- Supabase project provisioned once via Vercel Marketplace; migrations tracked in-repo (`supabase/migrations`) and applied via Supabase CLI.

## 10. Phased Plan

1. **Scaffold**: Next.js + Tailwind + shadcn, Supabase project, auth wired up, seed 2 accounts.
2. **Income**: schema, CRUD, per-person/month table view.
3. **Expenditures**: schema, CRUD, table view, category breakdown chart.
4. **Bills**: schema, CRUD, due-date list, mark-as-paid.
5. **Todos**: schema, CRUD, lists UI.
6. **Dashboard**: pull income + bills + expenditure into the net cashflow overview.
7. **Polish**: mobile responsiveness, dark mode, empty states.

## 11. Decisions

- **Currency**: GBP throughout (`Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP' })`).
- **Bill reminders**: no notifications in v1; candidate for v2.
- **Data seed**: starting from zero, no historical import.
- **Budgeting model**: driven by income vs. bills vs. expenditure (net cashflow), not fixed per-category caps.
- **Wage cadence**: monthly for both; either person can also log extra ad-hoc income for a given month (e.g. selling something) on top of the standard wage entry.
- **Attribution**: every income row belongs to exactly one person (`user_id not null`) — there's no unattributed row; "joint" is a computed view (sum across both people), not a separate data category.
