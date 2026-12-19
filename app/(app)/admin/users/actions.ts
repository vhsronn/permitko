"use server";

import { createClient as createBareClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { siteUrl, supabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

export type UserFormState = { error?: string; errors?: Record<string, string>; values?: Record<string, string> };

const ROLES = ["business_owner", "bplo_admin", "office_staff"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function field(form: FormData, k: string) {
  const v = form.get(k);
  return typeof v === "string" ? v.trim() : "";
}

async function adminOnly() {
  const profile = await getCurrentProfile();
  return profile?.role === "bplo_admin" ? profile : null;
}

function checkRole(role: string, officeId: string, errors: Record<string, string>) {
  if (!ROLES.includes(role)) errors.role = "Choose a role.";
  if (role === "office_staff" && !officeId) errors.office_id = "Choose the office this staff member belongs to.";
}

function dbMessage(error: { code?: string; message: string }) {
  return error.code === "23514" || error.code === "42501" ? error.message : "The account could not be saved. Try again.";
}

// PK-27: create a staff account. The new user gets an email to confirm the
// address, then signs in with the temporary password. If the email already has
// an account (for example, someone who registered as an owner), that account
// is given the role instead.
export async function addStaff(_prev: UserFormState, form: FormData): Promise<UserFormState> {
  if (!(await adminOnly())) return { error: "Only a BPLO admin can add accounts." };
  const values = {
    full_name: field(form, "full_name"), email: field(form, "email").toLowerCase(), role: field(form, "role"),
    office_id: field(form, "office_id"), position: field(form, "position"),
  };
  const password = typeof form.get("password") === "string" ? (form.get("password") as string) : "";
  const errors: Record<string, string> = {};
  if (values.full_name.length < 2) errors.full_name = "Enter the full name.";
  if (!EMAIL.test(values.email)) errors.email = "Enter a valid email address.";
  if (values.role === "business_owner") errors.role = "Owners register on their own. Choose BPLO admin or office staff.";
  checkRole(values.role, values.office_id, errors);
  if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) errors.password = "Use at least 8 characters with a letter and a number.";
  if (Object.keys(errors).length) return { errors, values };

  const supabase = await createClient();
  let userId: string | null = null;
  let existing = false;
  // A separate client without the admin's session, so signing the new user up
  // does not sign the admin out.
  const { url, key } = supabaseEnv();
  const bare = createBareClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await bare.auth.signUp({
    email: values.email, password,
    options: { emailRedirectTo: `${siteUrl()}/auth/confirm`, data: { full_name: values.full_name } },
  });
  if (error && error.code !== "user_already_exists" && error.code !== "email_exists") {
    return { error: error.code === "over_email_send_rate_limit" ? "Too many confirmation emails were sent. Wait an hour, or ask the person to register and then give their account the role here." : `The account could not be created: ${error.message}`, values };
  }
  if (data?.user && (data.user.identities?.length ?? 0) > 0) {
    userId = data.user.id;
  } else {
    const { data: found } = await supabase.rpc("admin_user_id", { account_email: values.email });
    userId = (found as string | null) ?? null;
    existing = true;
  }
  if (!userId) return { error: "The account could not be found or created. Try again.", values };

  const { error: updateError } = await supabase.from("profiles").update({
    role: values.role, office_id: values.role === "office_staff" ? values.office_id : null,
    position: values.position || null, ...(existing ? {} : { full_name: values.full_name }), is_active: true,
  }).eq("id", userId);
  if (updateError) return { error: dbMessage(updateError), values };
  revalidatePath("/admin/users");
  redirect(`/admin/users?${existing ? "updated" : "created"}=${encodeURIComponent(values.email)}`);
}

// PK-27: change an account's role, office, position or active status.
export async function updateUser(_prev: UserFormState, form: FormData): Promise<UserFormState> {
  if (!(await adminOnly())) return { error: "Only a BPLO admin can change accounts." };
  const id = field(form, "id");
  const values = {
    full_name: field(form, "full_name"), role: field(form, "role"), office_id: field(form, "office_id"),
    position: field(form, "position"), is_active: form.get("is_active") === "on" ? "on" : "",
  };
  const errors: Record<string, string> = {};
  if (values.full_name.length < 2) errors.full_name = "Enter the full name.";
  checkRole(values.role, values.office_id, errors);
  if (Object.keys(errors).length) return { errors, values };

  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({
    full_name: values.full_name, role: values.role, office_id: values.role === "office_staff" ? values.office_id : null,
    position: values.position || null, is_active: values.is_active === "on",
  }).eq("id", id);
  if (error) return { error: dbMessage(error), values };
  revalidatePath("/admin/users");
  redirect("/admin/users?saved=1");
}
