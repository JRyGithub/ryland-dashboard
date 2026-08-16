"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const incomeSchema = z.object({
  userId: z.string().uuid(),
  kind: z.enum(["wage", "other"]),
  label: z.string().trim().max(200).optional(),
  amount: z.coerce.number().positive().max(999999.99),
  receivedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date"),
});

export type IncomeInput = z.infer<typeof incomeSchema>;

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

export const createIncome = async (input: IncomeInput) => {
  const parsed = incomeSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase, user } = await requireHouseholdUser();
  if (!supabase || !user) {
    return { error: "Unauthorized" };
  }

  const { userId, kind, label, amount, receivedOn } = parsed.data;
  const { error } = await supabase.from("income").insert({
    user_id: userId,
    kind,
    label: label || null,
    amount,
    received_on: receivedOn,
    created_by: user.id,
  });

  if (error) {
    return { error: error.message };
  }
  return { success: true as const };
};

export const updateIncome = async (id: string, input: IncomeInput) => {
  const parsed = incomeSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase } = await requireHouseholdUser();
  if (!supabase) {
    return { error: "Unauthorized" };
  }

  const { userId, kind, label, amount, receivedOn } = parsed.data;
  const { error } = await supabase
    .from("income")
    .update({
      user_id: userId,
      kind,
      label: label || null,
      amount,
      received_on: receivedOn,
    })
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }
  return { success: true as const };
};

export const deleteIncome = async (id: string) => {
  const { supabase } = await requireHouseholdUser();
  if (!supabase) {
    return { error: "Unauthorized" };
  }

  const { error } = await supabase.from("income").delete().eq("id", id);

  if (error) {
    return { error: error.message };
  }
  return { success: true as const };
};
