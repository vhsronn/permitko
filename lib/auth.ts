import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { ROLE_HOME, type Profile, type Role } from "@/lib/types";

// The signed-in user's profile, read once per request. Null when signed out.
export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return null;

  const { data } = await supabase
    .from("profiles")
    .select("id, full_name, role, is_active, reviewing_offices(office_name)")
    .eq("id", userId)
    .single();
  if (!data || !data.is_active) return null;

  const office = data.reviewing_offices as unknown as { office_name: string } | null;
  return {
    id: data.id,
    email: (claims.claims.email as string | undefined) ?? "",
    fullName: data.full_name ?? "",
    role: data.role as Role,
    officeName: office?.office_name ?? null,
  };
});

// Use in a role's layout: sends visitors who are signed out to the login page
// and visitors with a different role to their own home page.
export async function requireRole(role: Role): Promise<Profile> {
  const profile = await getCurrentProfile();
  // /dashboard signs out a deactivated account; signed-out visitors go on to the sign-in page.
  if (!profile) redirect("/dashboard");
  if (profile.role !== role) redirect(ROLE_HOME[profile.role]);
  return profile;
}
