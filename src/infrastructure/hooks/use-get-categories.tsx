"use client";

import { useQuery } from "@tanstack/react-query";
import {
  fetchCategories,
  categoryKeys,
} from "@/infrastructure/queries/categories";
import { useSupabaseBrowserClient } from "./use-supabase-browser-client";

export const useGetCategories = () => {
  const supabase = useSupabaseBrowserClient();
  return useQuery({
    queryKey: categoryKeys.all,
    queryFn: () => fetchCategories(supabase),
  });
};
