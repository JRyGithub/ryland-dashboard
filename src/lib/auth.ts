import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Resolves a login username to the underlying Supabase Auth email, using
 * the service-role client since this runs before any session exists.
 * Returns null for both "no such username" and "no email on record" so
 * callers can give a uniform, non-enumerating response either way.
 */
export async function resolveUsernameToEmail(
  username: string,
): Promise<string | null> {
  const normalized = username.trim().toLowerCase();
  const admin = createAdminClient();

  const { data: member } = await admin
    .from("household_members")
    .select("user_id")
    .eq("username", normalized)
    .maybeSingle();

  if (!member) {
    return null;
  }

  const { data: authUser } = await admin.auth.admin.getUserById(
    member.user_id,
  );

  return authUser?.user?.email ?? null;
}
