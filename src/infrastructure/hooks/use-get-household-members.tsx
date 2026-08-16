"use client";

import { useQuery } from "@tanstack/react-query";
import {
  fetchMembers,
  memberKeys,
} from "@/infrastructure/queries/household-members";
import { useSupabaseBrowserClient } from "./use-supabase-browser-client";

export const useGetHouseholdMembers = () => {
  const supabase = useSupabaseBrowserClient();
  return useQuery({
    queryKey: memberKeys.all,
    queryFn: () => fetchMembers(supabase),
  });
};
