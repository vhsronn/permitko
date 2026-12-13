import { NextResponse, type NextRequest } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { ROLE_HOME } from "@/lib/types";

// Sends each signed-in user to the home page for their role.
export async function GET(request: NextRequest) {
  const profile = await getCurrentProfile();
  const target = profile ? ROLE_HOME[profile.role] : "/login";
  return NextResponse.redirect(new URL(target, request.nextUrl.origin));
}
