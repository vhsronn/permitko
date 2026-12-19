"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { BUSINESS_TYPES } from "@/lib/reference";
import { createClient } from "@/lib/supabase/server";

export type FeeFormState = { error?: string; errors?: Record<string, string>; values?: Record<string, string> };

const TYPES = ["fixed", "percent_of_gross_sales", "percent_of_capital", "percent_of_fees"];

function field(form: FormData, k: string) {
  const v = form.get(k);
  return typeof v === "string" ? v.trim() : "";
}

const num = (s: string) => (s === "" ? null : Number(s.replace(/[₱,\s%]/g, "")));

// PK-29: add or edit a fee rate, validated here and again in the database
// (Sequence Diagram 6). Every change is written to the activity log.
export async function saveFeeRate(_prev: FeeFormState, form: FormData): Promise<FeeFormState> {
  const profile = await getCurrentProfile();
  if (profile?.role !== "bplo_admin") return { error: "Only a BPLO admin can change fee rates." };
  const id = field(form, "id");
  const values = {
    fee_name: field(form, "fee_name"), fee_type: field(form, "fee_type"), business_type: field(form, "business_type"),
    rate_value: field(form, "rate_value"), min_amount: field(form, "min_amount"), max_amount: field(form, "max_amount"),
    effective_year: field(form, "effective_year"), is_active: id ? (form.get("is_active") === "on" ? "on" : "") : "on",
  };
  const errors: Record<string, string> = {};
  const rate = num(values.rate_value), min = num(values.min_amount), max = num(values.max_amount), year = Number(values.effective_year);
  if (values.fee_name.length < 2 || values.fee_name.length > 80) errors.fee_name = "Enter the fee name, 2 to 80 characters.";
  if (!TYPES.includes(values.fee_type)) errors.fee_type = "Choose how the fee is computed.";
  if (values.business_type && !(BUSINESS_TYPES as readonly string[]).includes(values.business_type)) errors.business_type = "Choose a listed business type.";
  if (rate === null || !Number.isFinite(rate) || rate < 0) errors.rate_value = "Enter a number of 0 or more.";
  else if (values.fee_type !== "fixed" && rate > 100) errors.rate_value = "A percent cannot be more than 100.";
  if (min !== null && (!Number.isFinite(min) || min < 0)) errors.min_amount = "Enter an amount of 0 or more, or leave it empty.";
  if (max !== null && (!Number.isFinite(max) || max < 0)) errors.max_amount = "Enter an amount of 0 or more, or leave it empty.";
  if (min !== null && max !== null && min > max) errors.max_amount = "The maximum must be at least the minimum.";
  if (!Number.isInteger(year) || year < 2000 || year > 2100) errors.effective_year = "Enter a year, for example 2027.";
  if (Object.keys(errors).length) return { errors, values };

  const row = {
    fee_name: values.fee_name, fee_type: values.fee_type, business_type: values.business_type || null,
    rate_value: rate, min_amount: min, max_amount: max, effective_year: year, is_active: values.is_active === "on",
  };
  const supabase = await createClient();
  const { error } = id ? await supabase.from("fee_rates").update(row).eq("id", id) : await supabase.from("fee_rates").insert(row);
  if (error) return { error: error.code === "23514" ? error.message : "The fee rate could not be saved. Try again.", values };
  revalidatePath("/admin/fees");
  redirect(`/admin/fees?year=${year}&saved=1`);
}

// PK-29: start a new year from last year's rates (BR-13: rates are per year).
export async function copyYear(form: FormData): Promise<void> {
  const from = Number(field(form, "from")), to = Number(field(form, "to"));
  const supabase = await createClient();
  const { data } = await supabase.rpc("copy_fee_rates", { from_year: from, to_year: to });
  revalidatePath("/admin/fees");
  redirect(`/admin/fees?year=${to}&copied=${Number(data ?? 0)}`);
}
