"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { deleteBill } from "@/app/(app)/bills/actions";
import { billKeys } from "@/infrastructure/queries/bills";

export const useDeleteBill = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteBill,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: billKeys.all });
    },
  });
};
