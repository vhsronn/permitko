"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { IN_REVIEW, parseBusiness, parseOwnerDetails } from "@/lib/businesses";
import { createClient } from "@/lib/supabase/server";

export type BusinessFormState = { error?: string; errors?: Record<string, string>; values?: Record<string, string>; saved?: boolean };

export async function saveBusiness(_prev: BusinessFormState, form: FormData): Promise<BusinessFormState> {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "business_owner") return { error: "Sign in as a business owner to save a business." };

  const { values, errors, row } = parseBusiness(form);
  if (Object.keys(errors).length) return { errors, values };

  const supabase = await createClient();
  const id = typeof form.get("id") === "string" ? (form.get("id") as string) : "";
  if (id) {
    const { data: busy } = await supabase.from("applications").select("id").eq("business_id", id).in("status", IN_REVIEW).limit(1);
    if (busy && busy.length) return { error: "This business has an application under review. You can edit it again after the permit is released or the application is returned.", values };
    const { error } = await supabase.from("businesses").update(row).eq("id", id);
    if (error) return { error: "The business could not be saved. Try again.", values };
  } else {
    const { error } = await supabase.from("businesses").insert({ ...row, owner_id: profile.id });
    if (error) return { error: "The business could not be saved. Try again.", values };
  }
  revalidatePath("/owner/businesses");
  redirect("/owner/businesses?saved=1");
}

export async function saveOwnerDetails(_prev: BusinessFormState, form: FormData): Promise<BusinessFormState> {
  const profile = await getCurrentProfile();
  if (!profile) return { error: "Sign in again to save your details." };
  const { values, errors, row } = parseOwnerDetails(form);
  if (Object.keys(errors).length) return { errors, values };
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update(row).eq("id", profile.id);
  if (error) return { error: "Your details could not be saved. Try again.", values };
  revalidatePath("/owner", "layout");
  return { saved: true, values };
}
