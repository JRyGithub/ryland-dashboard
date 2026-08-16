import type { SupabaseClient } from "@supabase/supabase-js";

export type CategoryRow = {
  id: string;
  name: string;
  kind: "expense" | "bill";
  color: string | null;
  is_archived: boolean;
};

export const categoryKeys = {
  all: ["categories"] as const,
};

export const fetchCategories = async (
  supabase: SupabaseClient,
): Promise<CategoryRow[]> => {
  const { data, error } = await supabase
    .from("categories")
    .select("id, name, kind, color, is_archived")
    .order("name");

  if (error) throw error;
  return data ?? [];
};
