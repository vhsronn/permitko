"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type ResultState = { error?: string; errors?: Record<string, string>; values?: Record<string, string> };

function field(form: FormData, k: string) {
  const v = form.get(k);
  return typeof v === "string" ? v.trim() : "";
}

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());

// PK-16: the office records its inspection result for one application.
export async function recordResult(_prev: ResultState, form: FormData): Promise<ResultState> {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "office_staff") return { error: "Only reviewing office staff can record results." };
  const id = field(form, "review_id");
  const result = field(form, "result");
  const date = field(form, "inspection_date");
  const remarks = field(form, "remarks");
  const values = { result, inspection_date: date, remarks };
  const errors: Record<string, string> = {};
  if (result !== "approved" && result !== "returned") errors.result = "Choose Approved or Returned.";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) errors.inspection_date = "Enter the inspection date.";
  else if (date > today()) errors.inspection_date = "The inspection date cannot be in the future.";
  if (result === "returned" && !remarks) errors.remarks = "Say what the owner must fix before your office can approve.";
  if (remarks.length > 1000) errors.remarks = "Keep the remarks under 1,000 characters.";
  if (Object.keys(errors).length) return { errors, values };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("office_reviews")
    .update({ result, inspection_date: date, remarks: remarks || null, reviewer_id: profile.id })
    .eq("id", id).select("id");
  if (error) return { error: error.code === "23514" || error.code === "42501" ? error.message : "The result could not be saved. Try again.", values };
  if (!data?.length) return { error: "This inspection is not assigned to your office.", values };
  revalidatePath("/office", "layout");
  redirect(`/office/inspections/${id}?saved=1`);
}
