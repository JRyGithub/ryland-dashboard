---
name: code-style
description: Project-specific code style rules for this repo's app-owned TypeScript/React code (src/app, non-ui src/components, app-authored src/lib helpers) — arrow functions, no blank lines in returned JSX, TanStack Query hooks under src/infrastructure/hooks for all Supabase reads/writes, zod schemas for all forms, prefer destructuring over repeated dotted access. Use before writing or editing any component, page, server action, hook, form, or helper in this codebase. Does not apply to shadcn-generated primitives in src/components/ui or vendored Supabase client boilerplate in src/lib/supabase.
---

# Code style — ryland-dashboard

Rules for code we author in this repo. Check this before writing or editing
any app-owned `.ts`/`.tsx` file. This is a growing list — append new rules
below as they come up, don't renumber existing ones.

## Scope

Applies to: everything under `src/app/**` (pages, layouts, client
components, server actions), non-`ui` files under `src/components/**`,
app-authored helpers under `src/lib/**` (e.g. `format.ts`, `auth.ts`), and
everything under `src/infrastructure/**` (query hooks, fetchers).

Does **not** apply to:
- `src/components/ui/**` — shadcn-generated primitives. Keep their stock
  `function` style so `shadcn diff` / component updates stay clean against
  upstream.
- Vendored setup snippets such as `src/lib/supabase/{client,server,middleware,admin}.ts`
  and the `cn()` helper in `src/lib/utils.ts` — these mirror
  Supabase's/shadcn's own docs verbatim; leave their shape alone so they're
  easy to diff against upstream if regenerated.

## Rules

1. **Arrow functions, not `function`.** Define components, event handlers,
   and helpers as `const foo = (...) => { ... }`. Don't use `function foo() {}`
   declarations or `function () {}` expressions, including nested/inline
   ones.

   ```tsx
   // Good
   const IncomeClient = ({ members, income }: Props) => { ... };
   const openAddDialog = () => { ... };
   onClick={() => handleDelete(row.id)}

   // Avoid
   function IncomeClient({ members, income }: Props) { ... }
   function openAddDialog() { ... }
   onClick={function () { handleDelete(row.id) }}
   ```

   For a page/layout default export, define the arrow function first and
   export it on its own line (`const Page = () => {...}; export default Page;`)
   rather than `export default function Page() {}`.

2. **No empty lines inside a component's returned JSX.** Once inside
   `return ( ... )`, keep the markup contiguous — no blank lines between
   sibling elements, or between a wrapper and its first/last child. Blank
   lines are still fine between statements *before* the `return`.

   ```tsx
   // Good
   return (
     <div>
       <Header />
       <Content />
     </div>
   );

   // Avoid
   return (
     <div>
       <Header />

       <Content />
     </div>
   );
   ```

3. **TanStack Query for all Supabase reads/writes, wrapped in a named hook under `src/infrastructure/hooks/` — never inline `useQuery`/`useMutation` in a component, and never a bare `supabase.from(...)` call inside one.** One hook per operation, named `use-<verb>-<thing>.tsx` (`use-get-income.tsx`, `use-create-income.tsx`, `use-update-income.tsx`, `use-delete-income.tsx`), exporting a single `use<Verb><Thing>` hook — so the same query/mutation can be reused from any component without re-deriving it. Query keys and the actual fetcher functions live one layer below, in `src/infrastructure/queries/<thing>.ts` — plain modules with **no** `"use client"` directive, each fetcher parameterized by a `SupabaseClient` so it runs both server-side (prefetch) and client-side (refetch) off the same function. Keep query modules organized by the thing they fetch, not by feature — `household-members.ts` lives in `infrastructure/queries/` rather than under `income/`, because more than one feature needs it.

   A Server Component page still prefetches directly with the server Supabase client (`@/lib/supabase/server`) via `queryClient.prefetchQuery`, wrapped in `<HydrationBoundary state={dehydrate(queryClient)}>` — that's the one place a raw fetch call is expected, since it's populating the cache the hooks then read from. Mutations stay Server Actions (zod-validated, RLS-enforced — see rule 4 and the auth pattern in `income/actions.ts`); the `use-<verb>-<thing>.tsx` mutation hook just wraps the action in `useMutation` and invalidates the relevant query key `onSuccess`.

   Reference implementation: `src/infrastructure/queries/income.ts` + `household-members.ts` (keys + fetchers), `src/infrastructure/hooks/use-get-income.tsx` + `use-get-household-members.tsx` + `use-create-income.tsx` + `use-update-income.tsx` + `use-delete-income.tsx` (the hooks), `src/infrastructure/hooks/use-supabase-browser-client.tsx` (shared memoized browser client used by the read hooks), `income/page.tsx` (prefetch + hydrate), `income/income-client.tsx` + `income/income-form.tsx` (hooks consumed from components), `src/lib/query-client.ts` + `src/components/providers.tsx` (the shared `QueryClient`/`QueryClientProvider` — don't recreate these per feature).

   ```tsx
   // Good — src/infrastructure/queries/income.ts (no "use client")
   export const incomeKeys = { all: ["income"] as const };
   export const fetchIncome = async (supabase: SupabaseClient) => { ... };

   // Good — src/infrastructure/hooks/use-get-income.tsx
   export const useGetIncome = () => {
     const supabase = useSupabaseBrowserClient();
     return useQuery({ queryKey: incomeKeys.all, queryFn: () => fetchIncome(supabase) });
   };

   // Good — in a component, any component
   const { data: income = [] } = useGetIncome();
   const { mutate: deleteIncome } = useDeleteIncome();

   // Avoid — useQuery/useMutation inlined directly in a component
   const { data } = useQuery({ queryKey: incomeKeys.all, queryFn: () => fetchIncome(supabase) });

   // Avoid — bare call inside a component, no caching/invalidation
   useEffect(() => {
     supabase.from("income").select("*").then(({ data }) => setIncome(data));
   }, []);
   ```

4. **Every form uses a zod schema with `react-hook-form`'s `zodResolver`.** No hand-rolled validation (manual `if (!value) setError(...)` chains) and no submitting raw, unvalidated `FormData`/state. Define the schema next to the form (client-side schema for UX, e.g. field-level messages) and validate again server-side in the Server Action with its own zod schema before touching the database — client validation is UX only, never the security boundary. See `income/income-form.tsx` (client schema) and `income/actions.ts` (server-side `incomeSchema`) as the reference pair.

5. **Favour destructuring over repeated dotted access.** If a value's property is read more than once in a scope — a hook's return object, a function parameter, a parsed/validated result — destructure it once at the top instead of repeating the path. Rename on destructure when the bare name would be ambiguous or collide (`const { mutate: deleteIncome, isPending: isDeleting } = useDeleteIncome();`).

   `eslint.config.mjs` enables the core `prefer-destructuring` rule (scoped the same as this skill) — it catches the simple case, `const x = obj.x` → `const { x } = obj`. It does **not** catch repeated inline access like `form.control` used three times, since that requires counting usages, not just pattern-matching one assignment — that case is a judgement call for review, not something lint enforces for you.

   ```tsx
   // Good
   const { control, register, handleSubmit, formState: { errors } } = form;
   const { userId, kind, label, amount, receivedOn } = parsed.data;

   // Avoid
   <Controller control={form.control} name="userId" ... />
   <Controller control={form.control} name="kind" ... />
   {form.formState.errors.userId && ...}
   { user_id: parsed.data.userId, kind: parsed.data.kind, label: parsed.data.label }
   ```

   Don't over-apply this: a value read exactly once (`onClick={() => handleDelete(row.id)}`, a single `supabase.from("income")...` chain) stays as direct access — destructuring it would just add a line for no reuse benefit.
