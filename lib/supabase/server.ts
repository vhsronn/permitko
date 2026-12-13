import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { supabaseEnv } from "@/lib/env";

// Supabase client for Server Components, Server Actions and Route Handlers.
// Create a new one for every request; never share it between requests.
export async function createClient() {
  // Read cookies first: it marks the page as per-request, so the build never
  // pre-renders a page that needs the signed-in user.
  const cookieStore = await cookies();
  // Supabase checks token expiry with the current time, so mark what follows
  // as request-time work (required with cacheComponents).
  await io();
  const { url, key } = supabaseEnv();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component, where cookies are read-only.
          // proxy.ts refreshes the session on every request, so this is safe to ignore.
        }
      },
    },
  });
}
