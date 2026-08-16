"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  updateCategory,
  type CategoryInput,
} from "@/app/(app)/expenditures/category-actions";
import { categoryKeys } from "@/infrastructure/queries/categories";

export const useUpdateCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: CategoryInput }) =>
      updateCategory(id, input),
    onSuccess: (result) => {
      if (result.error) return;
      queryClient.invalidateQueries({ queryKey: categoryKeys.all });
    },
  });
};
