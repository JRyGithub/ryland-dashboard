import type { SupabaseClient } from "@supabase/supabase-js";

export type BillFrequency = "monthly" | "yearly" | "one_off";

export type BillRow = {
  id: string;
  name: string;
  amount: string;
  category_id: string | null;
  due_day: number | null;
  frequency: BillFrequency;
  due_date: string | null;
  last_paid_on: string | null;
  created_by: string | null;
};

export const billKeys = {
  all: ["bills"] as const,
};

export const fetchBills = async (
  supabase: SupabaseClient,
): Promise<BillRow[]> => {
  const { data, error } = await supabase
    .from("bills")
    .select(
      "id, name, amount, category_id, due_day, frequency, due_date, last_paid_on, created_by",
    );

  if (error) throw error;
  return data ?? [];
};
