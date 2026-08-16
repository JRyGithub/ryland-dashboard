"use client";

import { useQuery } from "@tanstack/react-query";
import {
  fetchTransactions,
  transactionKeys,
} from "@/infrastructure/queries/transactions";
import { useSupabaseBrowserClient } from "./use-supabase-browser-client";

export const useGetTransactions = () => {
  const supabase = useSupabaseBrowserClient();
  return useQuery({
    queryKey: transactionKeys.all,
    queryFn: () => fetchTransactions(supabase),
  });
};
