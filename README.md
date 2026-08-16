# Family Dashboard

Household income, expenditure, bills, and shared todos. See [spec.md](./spec.md) for the full design.

Stack: Next.js (App Router) + Tailwind/shadcn + Supabase (Postgres + Auth), deployed on Vercel.

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a Supabase project (Vercel Marketplace → Supabase, or [supabase.com](https://supabase.com)), then copy its API URL and anon key:

   ```bash
   cp .env.local.example .env.local
   ```

   Fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

3. Apply the schema in `supabase/migrations/0001_init.sql` — either paste it into the Supabase SQL editor, or via the Supabase CLI:

   ```bash
   supabase link --project-ref <your-project-ref>
   supabase db push
   ```

4. Seed the two accounts (no in-app signup):
   - Create both users under Supabase → Authentication → Users (email + password).
   - Insert a matching row per user into `household_members` (SQL editor):

     ```sql
     insert into household_members (user_id, display_name) values
       ('<auth-user-id-1>', 'Josh'),
       ('<auth-user-id-2>', 'Wife');
     ```

5. Run the dev server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) — you'll be redirected to `/login`.

## Project structure

- `src/app/(app)/` — authenticated routes (dashboard, income, expenditures, bills, todos, settings), gated by `src/app/(app)/layout.tsx`.
- `src/app/login/` — sign-in page.
- `src/lib/supabase/` — browser/server Supabase clients and the session-refresh helper used by `src/proxy.ts` (Next.js 16's middleware equivalent).
- `supabase/migrations/` — SQL schema, applied in order.

## Deployment

Push to GitHub, import the repo into Vercel, add the Supabase env vars there too (or use the Vercel Marketplace Supabase integration to sync them automatically).
