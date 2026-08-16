"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createTransaction } from "@/app/(app)/expenditures/actions";
import { transactionKeys } from "@/infrastructure/queries/transactions";

export const useCreateTransaction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTransaction,
    onSuccess: (result) => {
      if (result.error) return;
      queryClient.invalidateQueries({ queryKey: transactionKeys.all });
    },
  });
};
