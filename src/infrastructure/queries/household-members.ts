import type { SupabaseClient } from "@supabase/supabase-js";

export type Member = {
  user_id: string;
  display_name: string;
};

export const memberKeys = {
  all: ["household-members"] as const,
};

export const fetchMembers = async (
  supabase: SupabaseClient,
): Promise<Member[]> => {
  const { data, error } = await supabase
    .from("household_members")
    .select("user_id, display_name")
    .order("display_name");

  if (error) throw error;
  return data ?? [];
};
