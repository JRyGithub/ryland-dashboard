"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createTodoItem } from "@/app/(app)/todos/actions";
import { todoItemKeys } from "@/infrastructure/queries/todo-items";

export const useCreateTodoItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTodoItem,
    onSuccess: (result) => {
      if (result.error) return;
      queryClient.invalidateQueries({ queryKey: todoItemKeys.all });
    },
  });
};
