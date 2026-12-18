"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { BUSINESS_TYPES } from "@/lib/reference";
import { createClient } from "@/lib/supabase/server";

export type OfficeFormState = {
  error?: string;
  errors?: Record<string, string>;
  values?: { office_name: string; business_types: string[]; is_active: boolean };
};

function parseOffice(form: FormData, isEdit: boolean) {
  const name = typeof form.get("office_name") === "string" ? (form.get("office_name") as string).trim() : "";
  const types = form.getAll("business_types").filter((t): t is string => typeof t === "string");
  const valid = types.filter((t) => (BUSINESS_TYPES as readonly string[]).includes(t));
  const values = { office_name: name, business_types: valid, is_active: isEdit ? form.get("is_active") === "on" : true };
  const errors: Record<string, string> = {};
  if (name.length < 2 || name.length > 80) errors.office_name = "Enter the office name, 2 to 80 characters.";
  if (valid.length !== types.length) errors.business_types = "Choose only from the listed business types.";
  return { values, errors };
}

async function requireAdmin() {
  const profile = await getCurrentProfile();
  return profile && profile.role === "bplo_admin" ? profile : null;
}

export async function createOffice(_prev: OfficeFormState, form: FormData): Promise<OfficeFormState> {
  if (!(await requireAdmin())) return { error: "Sign in as a BPLO admin to add an office." };
  const { values, errors } = parseOffice(form, false);
  if (Object.keys(errors).length) return { errors, values };

  const supabase = await createClient();
  const { error } = await supabase.from("reviewing_offices").insert({
    office_name: values.office_name, business_types: values.business_types, is_active: true,
  });
  if (error) {
    if (error.code === "23505") return { errors: { office_name: "An office with this name already exists." }, values };
    return { error: "The office could not be saved. Try again.", values };
  }
  revalidatePath("/admin/offices");
  redirect("/admin/offices");
}

export async function updateOffice(_prev: OfficeFormState, form: FormData): Promise<OfficeFormState> {
  if (!(await requireAdmin())) return { error: "Sign in as a BPLO admin to edit an office." };
  const id = typeof form.get("id") === "string" ? (form.get("id") as string) : "";
  if (!id) return { error: "The office could not be found." };
  const { values, errors } = parseOffice(form, true);
  if (Object.keys(errors).length) return { errors, values };

  const supabase = await createClient();
  const { error } = await supabase.from("reviewing_offices").update({
    office_name: values.office_name, business_types: values.business_types, is_active: values.is_active,
  }).eq("id", id);
  if (error) {
    if (error.code === "23505") return { errors: { office_name: "An office with this name already exists." }, values };
    return { error: "The office could not be saved. Try again.", values };
  }
  revalidatePath("/admin/offices");
  redirect("/admin/offices");
}
