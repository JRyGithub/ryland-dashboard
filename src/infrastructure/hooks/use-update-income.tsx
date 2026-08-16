"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateIncome, type IncomeInput } from "@/app/(app)/income/actions";
import { incomeKeys } from "@/infrastructure/queries/income";

export const useUpdateIncome = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: IncomeInput }) =>
      updateIncome(id, input),
    onSuccess: (result) => {
      if (result.error) return;
      queryClient.invalidateQueries({ queryKey: incomeKeys.all });
    },
  });
};
