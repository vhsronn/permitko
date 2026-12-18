"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { BUSINESS_TYPES } from "@/lib/reference";
import { createClient } from "@/lib/supabase/server";

export type RequirementFormState = {
  error?: string;
  errors?: Record<string, string>;
  values?: { name: string; description: string; applies_to: string[]; business_types: string[]; is_required: boolean; is_active: boolean };
};

const APP_TYPES = ["new", "renewal"];

function parseRequirement(form: FormData, isEdit: boolean) {
  const text = (k: string) => (typeof form.get(k) === "string" ? (form.get(k) as string).trim() : "");
  const list = (k: string) => form.getAll(k).filter((t): t is string => typeof t === "string");
  const applies = list("applies_to");
  const types = list("business_types");
  const values = {
    name: text("name"),
    description: text("description"),
    applies_to: applies.filter((a) => APP_TYPES.includes(a)),
    business_types: types.filter((t) => (BUSINESS_TYPES as readonly string[]).includes(t)),
    is_required: form.get("is_required") === "on",
    is_active: isEdit ? form.get("is_active") === "on" : true,
  };
  const errors: Record<string, string> = {};
  if (values.name.length < 2 || values.name.length > 120) errors.name = "Enter the document name, 2 to 120 characters.";
  if (values.description.length > 500) errors.description = "Keep the description to 500 characters or less.";
  if (values.applies_to.length === 0 || values.applies_to.length !== applies.length) errors.applies_to = "Choose at least one application type.";
  if (values.business_types.length !== types.length) errors.business_types = "Choose only from the listed business types.";
  return { values, errors };
}

async function requireAdmin() {
  const profile = await getCurrentProfile();
  return profile && profile.role === "bplo_admin" ? profile : null;
}

function row(values: NonNullable<RequirementFormState["values"]>) {
  return {
    name: values.name,
    description: values.description || null,
    applies_to: values.applies_to,
    business_types: values.business_types,
    is_required: values.is_required,
    is_active: values.is_active,
  };
}

export async function createRequirement(_prev: RequirementFormState, form: FormData): Promise<RequirementFormState> {
  if (!(await requireAdmin())) return { error: "Sign in as a BPLO admin to add a document." };
  const { values, errors } = parseRequirement(form, false);
  if (Object.keys(errors).length) return { errors, values };

  const supabase = await createClient();
  const { error } = await supabase.from("requirements").insert(row(values));
  if (error) return { error: "The document could not be saved. Try again.", values };
  revalidatePath("/admin/requirements");
  redirect("/admin/requirements");
}

export async function updateRequirement(_prev: RequirementFormState, form: FormData): Promise<RequirementFormState> {
  if (!(await requireAdmin())) return { error: "Sign in as a BPLO admin to edit a document." };
  const id = typeof form.get("id") === "string" ? (form.get("id") as string) : "";
  if (!id) return { error: "The document could not be found." };
  const { values, errors } = parseRequirement(form, true);
  if (Object.keys(errors).length) return { errors, values };

  const supabase = await createClient();
  const { error } = await supabase.from("requirements").update(row(values)).eq("id", id);
  if (error) return { error: "The document could not be saved. Try again.", values };
  revalidatePath("/admin/requirements");
  redirect("/admin/requirements");
}
