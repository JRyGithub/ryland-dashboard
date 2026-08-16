"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setTodoItemDone } from "@/app/(app)/todos/actions";
import {
  todoItemKeys,
  type TodoItemRow,
} from "@/infrastructure/queries/todo-items";

export const useSetTodoItemDone = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isDone }: { id: string; isDone: boolean }) =>
      setTodoItemDone(id, isDone),
    onMutate: async ({ id, isDone }) => {
      await queryClient.cancelQueries({ queryKey: todoItemKeys.all });
      const previousItems = queryClient.getQueryData<TodoItemRow[]>(
        todoItemKeys.all,
      );
      queryClient.setQueryData<TodoItemRow[]>(todoItemKeys.all, (items) =>
        items?.map((item) =>
          item.id === id ? { ...item, is_done: isDone } : item,
        ),
      );
      return { previousItems };
    },
    onError: (_error, _variables, context) => {
      if (context?.previousItems) {
        queryClient.setQueryData(todoItemKeys.all, context.previousItems);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: todoItemKeys.all });
    },
  });
};
