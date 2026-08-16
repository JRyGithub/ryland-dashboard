"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateTodoItem, type TodoItemInput } from "@/app/(app)/todos/actions";
import { todoItemKeys } from "@/infrastructure/queries/todo-items";

export const useUpdateTodoItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: TodoItemInput }) =>
      updateTodoItem(id, input),
    onSuccess: (result) => {
      if (result.error) return;
      queryClient.invalidateQueries({ queryKey: todoItemKeys.all });
    },
  });
};
