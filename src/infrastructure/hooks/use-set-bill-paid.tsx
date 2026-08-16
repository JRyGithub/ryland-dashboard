"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { setBillPaid } from "@/app/(app)/bills/actions";
import { billKeys } from "@/infrastructure/queries/bills";

export const useSetBillPaid = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isPaid }: { id: string; isPaid: boolean }) =>
      setBillPaid(id, isPaid),
    onSuccess: (result) => {
      if (result.error) return;
      queryClient.invalidateQueries({ queryKey: billKeys.all });
    },
  });
};
