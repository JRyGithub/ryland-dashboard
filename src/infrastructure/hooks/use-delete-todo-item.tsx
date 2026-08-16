"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteTodoItem } from "@/app/(app)/todos/actions";
import { todoItemKeys } from "@/infrastructure/queries/todo-items";

export const useDeleteTodoItem = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteTodoItem,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: todoItemKeys.all });
    },
  });
};
