"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date");

const billSchema = z
  .object({
    name: z.string().trim().min(1, "Name is required").max(200),
    amount: z.coerce.number().positive().max(999999.99),
    categoryId: z.string().uuid().nullable(),
    frequency: z.enum(["monthly", "yearly", "one_off"]),
    dueDay: z.coerce.number().int().min(1).max(31).nullable(),
    dueDate: isoDate.nullable(),
  })
  .refine((data) => data.frequency !== "monthly" || data.dueDay !== null, {
    message: "Choose a day of month",
    path: ["dueDay"],
  })
  .refine((data) => data.frequency === "monthly" || data.dueDate !== null, {
    message: "Choose a due date",
    path: ["dueDate"],
  });

export type BillInput = z.infer<typeof billSchema>;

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

export const createBill = async (input: BillInput) => {
  const parsed = billSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase, user } = await requireHouseholdUser();
  if (!supabase || !user) {
    return { error: "Unauthorized" };
  }

  const { name, amount, categoryId, frequency, dueDay, dueDate } =
    parsed.data;
  const { error } = await supabase.from("bills").insert({
    name,
    amount,
    category_id: categoryId,
    frequency,
    due_day: frequency === "monthly" ? dueDay : null,
    due_date: frequency === "monthly" ? null : dueDate,
    created_by: user.id,
  });

  if (error) {
    return { error: error.message };
  }
  return { success: true as const };
};

export const updateBill = async (id: string, input: BillInput) => {
  const parsed = billSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase } = await requireHouseholdUser();
  if (!supabase) {
    return { error: "Unauthorized" };
  }

  const { name, amount, categoryId, frequency, dueDay, dueDate } =
    parsed.data;
  const { error } = await supabase
    .from("bills")
    .update({
      name,
      amount,
      category_id: categoryId,
      frequency,
      due_day: frequency === "monthly" ? dueDay : null,
      due_date: frequency === "monthly" ? null : dueDate,
    })
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }
  return { success: true as const };
};

export const deleteBill = async (id: string) => {
  const { supabase } = await requireHouseholdUser();
  if (!supabase) {
    return { error: "Unauthorized" };
  }

  const { error } = await supabase.from("bills").delete().eq("id", id);

  if (error) {
    return { error: error.message };
  }
  return { success: true as const };
};

export const setBillPaid = async (id: string, isPaid: boolean) => {
  const { supabase } = await requireHouseholdUser();
  if (!supabase) {
    return { error: "Unauthorized" };
  }

  const { error } = await supabase
    .from("bills")
    .update({ last_paid_on: isPaid ? new Date().toISOString().slice(0, 10) : null })
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }
  return { success: true as const };
};
