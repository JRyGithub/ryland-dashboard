"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchBills, billKeys } from "@/infrastructure/queries/bills";
import { useSupabaseBrowserClient } from "./use-supabase-browser-client";

export const useGetBills = () => {
  const supabase = useSupabaseBrowserClient();
  return useQuery({
    queryKey: billKeys.all,
    queryFn: () => fetchBills(supabase),
  });
};
