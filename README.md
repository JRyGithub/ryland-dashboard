# Ryland Family Dashboard

Household income, expenditure, bills, and shared todos. See [spec.md](./spec.md) for the full design.

Stack: Next.js (App Router) + Tailwind/shadcn + Supabase (Postgres + Auth), deployed on Vercel.

## Local setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Create a Supabase project (Vercel Marketplace → Supabase, or [supabase.com](https://supabase.com)), then copy its API URL, anon key, and service role key:

   ```bash
   cp .env.local.example .env.local
   ```

   Fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` (Project Settings → API). The service role key is a server-only secret — it powers the username-login lookup and must never reach the browser or be committed.

3. Apply the schema in `supabase/migrations/` (in order) — either paste each file into the Supabase SQL editor, or via the Supabase CLI:

   ```bash
   supabase link --project-ref <your-project-ref>
   supabase db push
   ```

4. Seed the two accounts (no in-app signup):
   - Create both users under Supabase → Authentication → Users (email + password — the email itself is never shown in the UI, it's just Supabase Auth's underlying identifier).
   - Insert a matching row per user into `household_members`, choosing each person's login username (SQL editor):

     ```sql
     insert into household_members (user_id, display_name, username) values
       ('<auth-user-id-1>', 'Josh', 'husband'),
       ('<auth-user-id-2>', 'Wife', 'wife');
     ```

   Sign-in then uses `username` + password — the server resolves `username` to the matching Supabase Auth email behind the scenes (`src/app/login/actions.ts`).

5. Allow-list the password-reset redirect: Supabase dashboard → Authentication → URL Configuration → Redirect URLs → add `http://localhost:3000/auth/confirm` for local dev, plus your production URL's equivalent once deployed. Without this, Supabase silently ignores the `redirectTo` on reset emails and falls back to the Site URL.

6. Run the dev server:

   ```bash
   pnpm dev
   ```

   Open [http://localhost:3000](http://localhost:3000) — you'll be redirected to `/login`.

## Project structure

- `src/app/(app)/` — authenticated routes (dashboard, income, expenditures, bills, todos, settings), gated by `src/app/(app)/layout.tsx`.
- `src/app/login/`, `src/app/forgot-password/`, `src/app/reset-password/` — the auth flow. `src/app/auth/confirm/route.ts` exchanges the code from Supabase's reset email for a session before landing on `/reset-password`.
- `src/lib/auth.ts` — server-only username → email resolution, shared by sign-in and password-reset.
- `src/lib/supabase/` — browser/server/admin Supabase clients and the session-refresh helper used by `src/proxy.ts` (Next.js 16's middleware equivalent).
- `supabase/migrations/` — SQL schema, applied in order.

## Deployment

Push to GitHub, import the repo into Vercel, add the Supabase env vars there too (or use the Vercel Marketplace Supabase integration to sync them automatically).
