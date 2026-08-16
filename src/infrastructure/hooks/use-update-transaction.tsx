"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  updateTransaction,
  type TransactionInput,
} from "@/app/(app)/expenditures/actions";
import { transactionKeys } from "@/infrastructure/queries/transactions";

export const useUpdateTransaction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: TransactionInput }) =>
      updateTransaction(id, input),
    onSuccess: (result) => {
      if (result.error) return;
      queryClient.invalidateQueries({ queryKey: transactionKeys.all });
    },
  });
};
