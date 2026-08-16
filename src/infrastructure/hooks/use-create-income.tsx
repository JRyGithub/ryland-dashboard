"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createIncome } from "@/app/(app)/income/actions";
import { incomeKeys } from "@/infrastructure/queries/income";

export const useCreateIncome = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createIncome,
    onSuccess: (result) => {
      if (result.error) return;
      queryClient.invalidateQueries({ queryKey: incomeKeys.all });
    },
  });
};
