"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { todoListKeys } from "@/infrastructure/queries/todo-lists";
import { todoItemKeys } from "@/infrastructure/queries/todo-items";
import { useSupabaseBrowserClient } from "./use-supabase-browser-client";

// Realtime is used purely as a cache-invalidation trigger, not a data
// source — on any change, invalidate and let the normal fetcher refetch,
// rather than merging the payload into the cache (avoids races with
// optimistic mutations). Subscribed only while the Todos page is mounted,
// so connection/message usage tracks what's actually on-screen (spec.md §11).
export const useTodosRealtime = () => {
  const supabase = useSupabaseBrowserClient();
  const queryClient = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel("todos-sync")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "todo_lists" },
        () => queryClient.invalidateQueries({ queryKey: todoListKeys.all }),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "todo_items" },
        () => queryClient.invalidateQueries({ queryKey: todoItemKeys.all }),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [supabase, queryClient]);
};
