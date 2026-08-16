"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createTodoList } from "@/app/(app)/todos/actions";
import { todoListKeys } from "@/infrastructure/queries/todo-lists";

export const useCreateTodoList = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTodoList,
    onSuccess: (result) => {
      if (result.error) return;
      queryClient.invalidateQueries({ queryKey: todoListKeys.all });
    },
  });
};
