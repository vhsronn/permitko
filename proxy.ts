import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";
import { ROLE_HOME, type Role } from "@/lib/types";

const AREAS: Record<string, Role> = { "/owner": "business_owner", "/admin": "bplo_admin", "/office": "office_staff" };
const PROTECTED = Object.keys(AREAS);
const AUTH_PAGES = ["/login", "/register"];

function redirectKeepingCookies(to: URL, from: NextResponse) {
  const res = NextResponse.redirect(to);
  from.cookies.getAll().forEach((c) => res.cookies.set(c));
  return res;
}

// Refreshes the session on every request, keeps signed-out visitors out of the
// app, keeps signed-in users off the sign-in pages, and keeps each role in its
// own area. Each area's layout checks the role again (lib/auth.ts).
export async function proxy(request: NextRequest) {
  const { response, userId, supabase } = await updateSession(request);
  const path = request.nextUrl.pathname;
  const area = PROTECTED.find((p) => path === p || path.startsWith(p + "/"));

  if (!userId && area) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", path);
    return redirectKeepingCookies(login, response);
  }
  if (userId && (path === "/" || AUTH_PAGES.includes(path))) {
    return redirectKeepingCookies(new URL("/dashboard", request.url), response);
  }
  // Each role has its own area. Send users who open another role's area to their own.
  if (userId && area && supabase) {
    const { data } = await supabase.from("profiles").select("role").eq("id", userId).single();
    const role = data?.role as Role | undefined;
    if (role && AREAS[area] !== role) {
      return redirectKeepingCookies(new URL(ROLE_HOME[role], request.url), response);
    }
  }
  return response;
}

export const config = {
  matcher: [
    // Every path except static files and images.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
