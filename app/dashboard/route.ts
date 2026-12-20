import { NextResponse, type NextRequest } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { ROLE_HOME } from "@/lib/types";

// Sends each signed-in user to the home page for their role. A user who is
// signed in but has no active profile (deactivated, PK-27) is signed out,
// instead of bouncing between this page and the sign-in page.
export async function GET(request: NextRequest) {
  const profile = await getCurrentProfile();
  if (profile) return NextResponse.redirect(new URL(ROLE_HOME[profile.role], request.nextUrl.origin));
  if (!isSupabaseConfigured()) return NextResponse.redirect(new URL("/login", request.nextUrl.origin));
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims?.sub) {
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL("/login?deactivated=1", request.nextUrl.origin));
  }
  return NextResponse.redirect(new URL("/login", request.nextUrl.origin));
}
