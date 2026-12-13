import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

const PROTECTED = ["/owner", "/admin", "/office"];
const AUTH_PAGES = ["/login", "/register"];

function redirectKeepingCookies(to: URL, from: NextResponse) {
  const res = NextResponse.redirect(to);
  from.cookies.getAll().forEach((c) => res.cookies.set(c));
  return res;
}

// Refreshes the session on every request, keeps signed-out visitors out of the
// app, and keeps signed-in users off the sign-in pages. Which role may open
// which area is checked again in each area's layout (lib/auth.ts).
export async function proxy(request: NextRequest) {
  const { response, userId } = await updateSession(request);
  const path = request.nextUrl.pathname;

  if (!userId && PROTECTED.some((p) => path === p || path.startsWith(p + "/"))) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", path);
    return redirectKeepingCookies(login, response);
  }
  if (userId && (path === "/" || AUTH_PAGES.includes(path))) {
    return redirectKeepingCookies(new URL("/dashboard", request.url), response);
  }
  return response;
}

export const config = {
  matcher: [
    // Every path except static files and images.
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
