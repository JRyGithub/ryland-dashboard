"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteTransaction } from "@/app/(app)/expenditures/actions";
import { transactionKeys } from "@/infrastructure/queries/transactions";

export const useDeleteTransaction = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteTransaction,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: transactionKeys.all });
    },
  });
};
