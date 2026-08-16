"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date");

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

const todoListSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(200),
});

export type TodoListInput = z.infer<typeof todoListSchema>;

export const createTodoList = async (input: TodoListInput) => {
  const parsed = todoListSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase, user } = await requireHouseholdUser();
  if (!supabase || !user) {
    return { error: "Unauthorized" };
  }

  const { error } = await supabase
    .from("todo_lists")
    .insert({ name: parsed.data.name, created_by: user.id });

  if (error) {
    return { error: error.message };
  }
  return { success: true as const };
};

export const updateTodoList = async (id: string, input: TodoListInput) => {
  const parsed = todoListSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase } = await requireHouseholdUser();
  if (!supabase) {
    return { error: "Unauthorized" };
  }

  const { error } = await supabase
    .from("todo_lists")
    .update({ name: parsed.data.name })
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }
  return { success: true as const };
};

export const deleteTodoList = async (id: string) => {
  const { supabase } = await requireHouseholdUser();
  if (!supabase) {
    return { error: "Unauthorized" };
  }

  const { error } = await supabase.from("todo_lists").delete().eq("id", id);

  if (error) {
    return { error: error.message };
  }
  return { success: true as const };
};

const todoItemSchema = z.object({
  listId: z.string().uuid(),
  text: z.string().trim().min(1, "Text is required").max(500),
  assignedTo: z.string().uuid().nullable(),
  dueDate: isoDate.nullable(),
});

export type TodoItemInput = z.infer<typeof todoItemSchema>;

export const createTodoItem = async (input: TodoItemInput) => {
  const parsed = todoItemSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase } = await requireHouseholdUser();
  if (!supabase) {
    return { error: "Unauthorized" };
  }

  const { listId, text, assignedTo, dueDate } = parsed.data;
  const { error } = await supabase.from("todo_items").insert({
    list_id: listId,
    text,
    assigned_to: assignedTo,
    due_date: dueDate,
  });

  if (error) {
    return { error: error.message };
  }
  return { success: true as const };
};

export const updateTodoItem = async (id: string, input: TodoItemInput) => {
  const parsed = todoItemSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const { supabase } = await requireHouseholdUser();
  if (!supabase) {
    return { error: "Unauthorized" };
  }

  const { listId, text, assignedTo, dueDate } = parsed.data;
  const { error } = await supabase
    .from("todo_items")
    .update({
      list_id: listId,
      text,
      assigned_to: assignedTo,
      due_date: dueDate,
    })
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }
  return { success: true as const };
};

export const deleteTodoItem = async (id: string) => {
  const { supabase } = await requireHouseholdUser();
  if (!supabase) {
    return { error: "Unauthorized" };
  }

  const { error } = await supabase.from("todo_items").delete().eq("id", id);

  if (error) {
    return { error: error.message };
  }
  return { success: true as const };
};

export const setTodoItemDone = async (id: string, isDone: boolean) => {
  const { supabase } = await requireHouseholdUser();
  if (!supabase) {
    return { error: "Unauthorized" };
  }

  const { error } = await supabase
    .from("todo_items")
    .update({ is_done: isDone })
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }
  return { success: true as const };
};
