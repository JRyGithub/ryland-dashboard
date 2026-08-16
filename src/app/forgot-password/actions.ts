"use server";

import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { resolveUsernameToEmail } from "@/lib/auth";

const GENERIC_MESSAGE =
  "If that username exists, we've sent a password reset email.";

async function getOrigin() {
  const headerList = await headers();
  const origin = headerList.get("origin");
  if (origin) return origin;

  const host = headerList.get("host") ?? "localhost:3000";
  const protocol = host.startsWith("localhost") ? "http" : "https";
  return `${protocol}://${host}`;
}

export async function requestPasswordReset(username: string) {
  const email = await resolveUsernameToEmail(username);

  if (email) {
    const origin = await getOrigin();
    const supabase = await createClient();
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${origin}/auth/confirm?next=/reset-password`,
    });
  }

  // Same response whether or not the username exists — avoids leaking
  // which usernames are valid.
  return { message: GENERIC_MESSAGE };
}
