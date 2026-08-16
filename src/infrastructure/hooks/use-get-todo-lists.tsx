"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchTodoLists, todoListKeys } from "@/infrastructure/queries/todo-lists";
import { useSupabaseBrowserClient } from "./use-supabase-browser-client";

export const useGetTodoLists = () => {
  const supabase = useSupabaseBrowserClient();
  return useQuery({
    queryKey: todoListKeys.all,
    queryFn: () => fetchTodoLists(supabase),
  });
};
