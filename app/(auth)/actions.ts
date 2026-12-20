"use server";

import { redirect } from "next/navigation";
import { isSupabaseConfigured, siteUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { ROLE_HOME, type Role } from "@/lib/types";
import { safeNext, validateRegistration, validateSignIn, type FieldErrors } from "@/lib/validation";

export type FormState = {
  error?: string;
  fieldErrors?: FieldErrors;
  values?: Record<string, string>;
  done?: boolean;
};

const NOT_CONFIGURED = "PermitKo is not connected to Supabase yet. Ask the administrator to set it up.";

function text(form: FormData, name: string) {
  const v = form.get(name);
  return typeof v === "string" ? v.trim() : "";
}

export async function signIn(_prev: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email").toLowerCase();
  const password = typeof form.get("password") === "string" ? (form.get("password") as string) : "";
  const values = { email };

  const fieldErrors = validateSignIn({ email, password });
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };
  if (!isSupabaseConfigured()) return { error: NOT_CONFIGURED, values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "email_not_confirmed")
      return { error: "Confirm your email first. Open the link we sent when you registered.", values };
    if (error.code === "invalid_credentials")
      return { error: "The email or password is incorrect.", values };
    return { error: "Sign-in failed. Try again in a moment.", values };
  }

  // PK-27: a deactivated account cannot sign in.
  const { data: profile } = await supabase.from("profiles").select("role, is_active").eq("id", data.user.id).single();
  if (profile && !profile.is_active) {
    await supabase.auth.signOut();
    return { error: "This account is deactivated. Contact the BPLO if you think this is a mistake.", values };
  }
  await supabase.rpc("log_event", { event: "login" });
  // Go straight to the page for this user's role, or back to where they were going.
  const home = profile ? ROLE_HOME[profile.role as Role] : "/dashboard";
  redirect(safeNext(form.get("next")) ?? home);
}

export async function register(_prev: FormState, form: FormData): Promise<FormState> {
  const input = {
    fullName: text(form, "fullName"),
    email: text(form, "email").toLowerCase(),
    contactNumber: text(form, "contactNumber").replace(/[\s-]/g, ""),
    password: typeof form.get("password") === "string" ? (form.get("password") as string) : "",
    confirmPassword: typeof form.get("confirmPassword") === "string" ? (form.get("confirmPassword") as string) : "",
  };
  const values = { fullName: input.fullName, email: input.email, contactNumber: input.contactNumber };

  const fieldErrors = validateRegistration(input);
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };
  if (!isSupabaseConfigured()) return { error: NOT_CONFIGURED, values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      emailRedirectTo: `${siteUrl()}/auth/confirm`,
      data: { full_name: input.fullName, contact_number: input.contactNumber || null },
    },
  });
  if (error) {
    if (error.code === "user_already_exists" || error.code === "email_exists")
      return { fieldErrors: { email: "An account with this email already exists. Sign in instead." }, values };
    if (error.code === "weak_password")
      return { fieldErrors: { password: "Choose a stronger password." }, values };
    return { error: "Registration failed. Try again in a moment.", values };
  }
  return { done: true, values };
}

export async function signOut() {
  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
