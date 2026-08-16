"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateBill, type BillInput } from "@/app/(app)/bills/actions";
import { billKeys } from "@/infrastructure/queries/bills";

export const useUpdateBill = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: BillInput }) =>
      updateBill(id, input),
    onSuccess: (result) => {
      if (result.error) return;
      queryClient.invalidateQueries({ queryKey: billKeys.all });
    },
  });
};
