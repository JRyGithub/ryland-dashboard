"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchIncome, incomeKeys } from "@/infrastructure/queries/income";
import { useSupabaseBrowserClient } from "./use-supabase-browser-client";

export const useGetIncome = () => {
  const supabase = useSupabaseBrowserClient();
  return useQuery({
    queryKey: incomeKeys.all,
    queryFn: () => fetchIncome(supabase),
  });
};
