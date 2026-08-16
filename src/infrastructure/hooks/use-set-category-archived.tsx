"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setCategoryArchived } from "@/app/(app)/expenditures/category-actions";
import { categoryKeys } from "@/infrastructure/queries/categories";

export const useSetCategoryArchived = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isArchived }: { id: string; isArchived: boolean }) =>
      setCategoryArchived(id, isArchived),
    onSuccess: (result) => {
      if (result.error) return;
      queryClient.invalidateQueries({ queryKey: categoryKeys.all });
    },
  });
};
