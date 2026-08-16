"use server";

import { createClient } from "@/lib/supabase/server";
import { resolveUsernameToEmail } from "@/lib/auth";

const GENERIC_ERROR = "Invalid username or password";

export async function signInWithUsername(username: string, password: string) {
  const email = await resolveUsernameToEmail(username);

  if (!email) {
    return { error: GENERIC_ERROR };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error: GENERIC_ERROR };
  }

  return { success: true as const };
}
