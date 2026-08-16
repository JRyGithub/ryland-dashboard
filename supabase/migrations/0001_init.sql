-- Family Dashboard — initial schema (spec.md §6)
--
-- household_members is a two-row allowlist, seeded manually (Supabase
-- dashboard or `supabase auth admin` / SQL editor) after creating the two
-- auth.users accounts — there is no in-app signup route.

create table household_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  created_at timestamptz not null default now()
);

-- security definer avoids RLS recursion when policies below query this table
create or replace function is_household_member()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from household_members where user_id = auth.uid()
  );
$$;

create table categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null check (kind in ('expense', 'bill')),
  color text
);

create table income (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references household_members(user_id),
  kind text not null check (kind in ('wage', 'other')),
  label text,
  amount numeric(10, 2) not null,
  received_on date not null,
  created_by uuid references household_members(user_id),
  created_at timestamptz not null default now()
);

create table transactions (
  id uuid primary key default gen_random_uuid(),
  amount numeric(10, 2) not null,
  category_id uuid references categories(id),
  description text,
  occurred_on date not null,
  created_by uuid references household_members(user_id),
  created_at timestamptz not null default now()
);

create table bills (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  amount numeric(10, 2) not null,
  category_id uuid references categories(id),
  due_day int,
  frequency text not null check (frequency in ('monthly', 'yearly', 'one_off')),
  due_date date,
  is_paid boolean not null default false,
  created_by uuid references household_members(user_id),
  created_at timestamptz not null default now()
);

create table todo_lists (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_by uuid references household_members(user_id),
  created_at timestamptz not null default now()
);

create table todo_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references todo_lists(id) on delete cascade,
  text text not null,
  is_done boolean not null default false,
  assigned_to uuid references household_members(user_id),
  due_date date,
  created_at timestamptz not null default now()
);

create index income_user_id_received_on_idx on income (user_id, received_on);
create index transactions_category_id_occurred_on_idx on transactions (category_id, occurred_on);
create index bills_due_date_idx on bills (due_date);
create index todo_items_list_id_idx on todo_items (list_id);

-- Row Level Security: every table is scoped to the two household members.
alter table household_members enable row level security;
alter table categories enable row level security;
alter table income enable row level security;
alter table transactions enable row level security;
alter table bills enable row level security;
alter table todo_lists enable row level security;
alter table todo_items enable row level security;

-- household_members: readable by household members, no client-side writes
-- (accounts are seeded manually, not through the app).
create policy "household can read household_members" on household_members
  for select using (is_household_member());

create policy "household can read categories" on categories
  for select using (is_household_member());
create policy "household can write categories" on categories
  for insert with check (is_household_member());
create policy "household can update categories" on categories
  for update using (is_household_member()) with check (is_household_member());
create policy "household can delete categories" on categories
  for delete using (is_household_member());

create policy "household can read income" on income
  for select using (is_household_member());
create policy "household can write income" on income
  for insert with check (is_household_member());
create policy "household can update income" on income
  for update using (is_household_member()) with check (is_household_member());
create policy "household can delete income" on income
  for delete using (is_household_member());

create policy "household can read transactions" on transactions
  for select using (is_household_member());
create policy "household can write transactions" on transactions
  for insert with check (is_household_member());
create policy "household can update transactions" on transactions
  for update using (is_household_member()) with check (is_household_member());
create policy "household can delete transactions" on transactions
  for delete using (is_household_member());

create policy "household can read bills" on bills
  for select using (is_household_member());
create policy "household can write bills" on bills
  for insert with check (is_household_member());
create policy "household can update bills" on bills
  for update using (is_household_member()) with check (is_household_member());
create policy "household can delete bills" on bills
  for delete using (is_household_member());

create policy "household can read todo_lists" on todo_lists
  for select using (is_household_member());
create policy "household can write todo_lists" on todo_lists
  for insert with check (is_household_member());
create policy "household can update todo_lists" on todo_lists
  for update using (is_household_member()) with check (is_household_member());
create policy "household can delete todo_lists" on todo_lists
  for delete using (is_household_member());

create policy "household can read todo_items" on todo_items
  for select using (is_household_member());
create policy "household can write todo_items" on todo_items
  for insert with check (is_household_member());
create policy "household can update todo_items" on todo_items
  for update using (is_household_member()) with check (is_household_member());
create policy "household can delete todo_items" on todo_items
  for delete using (is_household_member());
