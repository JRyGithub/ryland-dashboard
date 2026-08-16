"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createCategory } from "@/app/(app)/expenditures/category-actions";
import { categoryKeys } from "@/infrastructure/queries/categories";

export const useCreateCategory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCategory,
    onSuccess: (result) => {
      if (result.error) return;
      queryClient.invalidateQueries({ queryKey: categoryKeys.all });
    },
  });
};
