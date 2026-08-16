import type { SupabaseClient } from "@supabase/supabase-js";

export type TodoItemRow = {
  id: string;
  list_id: string;
  text: string;
  is_done: boolean;
  assigned_to: string | null;
  due_date: string | null;
  created_at: string;
};

export const todoItemKeys = {
  all: ["todo-items"] as const,
};

export const fetchTodoItems = async (
  supabase: SupabaseClient,
): Promise<TodoItemRow[]> => {
  const { data, error } = await supabase
    .from("todo_items")
    .select("id, list_id, text, is_done, assigned_to, due_date, created_at")
    .order("created_at");

  if (error) throw error;
  return data ?? [];
};
