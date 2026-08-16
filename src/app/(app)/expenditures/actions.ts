"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const transactionSchema = z.object({
  categoryId: z.string().uuid().nullable(),
  description: z.string().trim().max(200).optional(),
  amount: z.coerce.number().positive().max(999999.99),
  occurredOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date"),
});

export type TransactionInput = z.infer<typeof transactionSchema>;

const requireHouseholdUser = async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase: null, user: null };
  }

  const { data: member } = await supabase
    .from("household_members")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!member) {
    return { supabase: null, user: null };
  }

  return { supabase, user };
};

export const createTransaction = async (input: TransactionInput) => {
  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase, user } = await requireHouseholdUser();
  if (!supabase || !user) {
    return { error: "Unauthorized" };
  }

  const { categoryId, description, amount, occurredOn } = parsed.data;
  const { error } = await supabase.from("transactions").insert({
    category_id: categoryId,
    description: description || null,
    amount,
    occurred_on: occurredOn,
    created_by: user.id,
  });

  if (error) {
    return { error: error.message };
  }
  return { success: true as const };
};

export const updateTransaction = async (
  id: string,
  input: TransactionInput,
) => {
  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase } = await requireHouseholdUser();
  if (!supabase) {
    return { error: "Unauthorized" };
  }

  const { categoryId, description, amount, occurredOn } = parsed.data;
  const { error } = await supabase
    .from("transactions")
    .update({
      category_id: categoryId,
      description: description || null,
      amount,
      occurred_on: occurredOn,
    })
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }
  return { success: true as const };
};

export const deleteTransaction = async (id: string) => {
  const { supabase } = await requireHouseholdUser();
  if (!supabase) {
    return { error: "Unauthorized" };
  }

  const { error } = await supabase.from("transactions").delete().eq("id", id);

  if (error) {
    return { error: error.message };
  }
  return { success: true as const };
};
