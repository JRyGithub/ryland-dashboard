"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateTodoList, type TodoListInput } from "@/app/(app)/todos/actions";
import { todoListKeys } from "@/infrastructure/queries/todo-lists";

export const useUpdateTodoList = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: TodoListInput }) =>
      updateTodoList(id, input),
    onSuccess: (result) => {
      if (result.error) return;
      queryClient.invalidateQueries({ queryKey: todoListKeys.all });
    },
  });
};
