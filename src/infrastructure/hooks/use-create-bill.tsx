"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createBill } from "@/app/(app)/bills/actions";
import { billKeys } from "@/infrastructure/queries/bills";

export const useCreateBill = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createBill,
    onSuccess: (result) => {
      if (result.error) return;
      queryClient.invalidateQueries({ queryKey: billKeys.all });
    },
  });
};
