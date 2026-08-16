"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchTodoItems, todoItemKeys } from "@/infrastructure/queries/todo-items";
import { useSupabaseBrowserClient } from "./use-supabase-browser-client";

export const useGetTodoItems = () => {
  const supabase = useSupabaseBrowserClient();
  return useQuery({
    queryKey: todoItemKeys.all,
    queryFn: () => fetchTodoItems(supabase),
  });
};
