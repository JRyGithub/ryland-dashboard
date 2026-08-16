"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const categorySchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Invalid color")
    .nullable(),
});

export type CategoryInput = z.infer<typeof categorySchema>;

const requireHouseholdUser = async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { supabase: null };
  }

  const { data: member } = await supabase
    .from("household_members")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!member) {
    return { supabase: null };
  }

  return { supabase };
};

export const createCategory = async (input: CategoryInput) => {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase } = await requireHouseholdUser();
  if (!supabase) {
    return { error: "Unauthorized" };
  }

  const { name, color } = parsed.data;
  const { error } = await supabase.from("categories").insert({
    name,
    color,
    kind: "expense",
  });

  if (error) {
    return { error: error.message };
  }
  return { success: true as const };
};

export const updateCategory = async (id: string, input: CategoryInput) => {
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase } = await requireHouseholdUser();
  if (!supabase) {
    return { error: "Unauthorized" };
  }

  const { name, color } = parsed.data;
  const { error } = await supabase
    .from("categories")
    .update({ name, color })
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }
  return { success: true as const };
};

export const setCategoryArchived = async (id: string, isArchived: boolean) => {
  const { supabase } = await requireHouseholdUser();
  if (!supabase) {
    return { error: "Unauthorized" };
  }

  const { error } = await supabase
    .from("categories")
    .update({ is_archived: isArchived })
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }
  return { success: true as const };
};
