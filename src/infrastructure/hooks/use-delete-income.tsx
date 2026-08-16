"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteIncome } from "@/app/(app)/income/actions";
import { incomeKeys } from "@/infrastructure/queries/income";

export const useDeleteIncome = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteIncome,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: incomeKeys.all });
    },
  });
};
