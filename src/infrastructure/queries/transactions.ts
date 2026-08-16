import type { SupabaseClient } from "@supabase/supabase-js";

export type TransactionRow = {
  id: string;
  amount: string;
  category_id: string | null;
  description: string | null;
  occurred_on: string;
  created_by: string | null;
};

export const transactionKeys = {
  all: ["transactions"] as const,
};

export const fetchTransactions = async (
  supabase: SupabaseClient,
): Promise<TransactionRow[]> => {
  const { data, error } = await supabase
    .from("transactions")
    .select("id, amount, category_id, description, occurred_on, created_by")
    .order("occurred_on", { ascending: false });

  if (error) throw error;
  return data ?? [];
};
