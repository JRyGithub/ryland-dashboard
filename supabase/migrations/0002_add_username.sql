-- Username-based login (spec.md §5): the sign-in form collects a username,
-- resolved server-side (service-role client, before a session exists) to
-- the underlying auth.users email that Supabase Auth actually checks.
alter table household_members
  add column username text not null unique;
