import type { SupabaseClient } from "@supabase/supabase-js";

export type IncomeRow = {
  id: string;
  user_id: string;
  kind: "wage" | "other";
  label: string | null;
  amount: string;
  received_on: string;
  created_by: string | null;
};

export const incomeKeys = {
  all: ["income"] as const,
};

export const fetchIncome = async (
  supabase: SupabaseClient,
): Promise<IncomeRow[]> => {
  const { data, error } = await supabase
    .from("income")
    .select("id, user_id, kind, label, amount, received_on, created_by")
    .order("received_on", { ascending: false });

  if (error) throw error;
  return data ?? [];
};
