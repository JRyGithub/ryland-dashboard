import type { SupabaseClient } from "@supabase/supabase-js";

export type TodoListRow = {
  id: string;
  name: string;
  created_by: string | null;
  created_at: string;
};

export const todoListKeys = {
  all: ["todo-lists"] as const,
};

export const fetchTodoLists = async (
  supabase: SupabaseClient,
): Promise<TodoListRow[]> => {
  const { data, error } = await supabase
    .from("todo_lists")
    .select("id, name, created_by, created_at")
    .order("created_at");

  if (error) throw error;
  return data ?? [];
};
