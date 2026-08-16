"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteTodoList } from "@/app/(app)/todos/actions";
import { todoListKeys } from "@/infrastructure/queries/todo-lists";
import { todoItemKeys } from "@/infrastructure/queries/todo-items";

export const useDeleteTodoList = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteTodoList,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: todoListKeys.all });
      queryClient.invalidateQueries({ queryKey: todoItemKeys.all });
    },
  });
};
