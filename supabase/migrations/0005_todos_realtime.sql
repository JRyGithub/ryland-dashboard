-- Todos phase (spec.md §7.5, §11): real-time-ish sync between the two of
-- you uses Supabase Realtime's postgres_changes, which only fires for
-- tables explicitly added to the supabase_realtime publication.
alter publication supabase_realtime add table todo_lists;
alter publication supabase_realtime add table todo_items;
