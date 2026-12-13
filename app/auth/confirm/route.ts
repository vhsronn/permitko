import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

// The link in the confirmation email lands here. Supabase sends either a
// one-time code (default template) or a token hash (custom template).
export async function GET(request: NextRequest) {
  const url = request.nextUrl;
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  if (!isSupabaseConfigured()) return NextResponse.redirect(new URL("/login?error=link", url.origin));
  const supabase = await createClient();

  let ok = false;
  if (code) {
    ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  } else if (tokenHash && type) {
    ok = !(await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error;
  }

  if (!ok) return NextResponse.redirect(new URL("/login?error=link", url.origin));
  // Signed in by the link: go straight to the right dashboard.
  return NextResponse.redirect(new URL("/dashboard", url.origin));
}
