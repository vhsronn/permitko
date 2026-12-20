"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/auth";
import { EDITABLE, FILE_TYPES } from "@/lib/applications";
import { emailNotifications } from "@/lib/notify";
import { createClient } from "@/lib/supabase/server";

export type ActionState = { error?: string; errors?: Record<string, string>; ok?: boolean; values?: Record<string, string> };

const OPEN = ["draft", "submitted", "under_document_review", "for_office_review", "returned", "approved", "for_payment", "paid"];

function field(form: FormData, k: string) {
  const v = form.get(k);
  return typeof v === "string" ? v.trim() : "";
}

// PK-09 and PK-10: start a new or renewal application for one of the owner's businesses.
export async function createApplication(_prev: ActionState, form: FormData): Promise<ActionState> {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "business_owner") return { error: "Sign in as a business owner to apply." };
  const businessId = field(form, "business_id");
  const type = field(form, "application_type");
  const errors: Record<string, string> = {};
  if (!businessId) errors.business_id = "Choose the business this permit is for.";
  if (type !== "new" && type !== "renewal") errors.application_type = "Choose New or Renewal.";
  const values = { business_id: businessId, application_type: type };
  if (Object.keys(errors).length) return { errors, values };

  const supabase = await createClient();
  const { data: business } = await supabase.from("businesses").select("id, gross_sales").eq("id", businessId).maybeSingle();
  if (!business) return { errors: { business_id: "Choose one of your businesses." }, values };

  // One open application per business at a time.
  const { data: open } = await supabase.from("applications").select("id").eq("business_id", businessId).in("status", OPEN).limit(1);
  if (open && open.length) redirect(`/owner/applications/${open[0].id}?existing=1`);

  let previousPermitId: string | null = null;
  if (type === "renewal") {
    const { data: permit } = await supabase.from("permits").select("id").eq("business_id", businessId).order("issue_date", { ascending: false }).limit(1).maybeSingle();
    if (!permit) return { errors: { application_type: "A renewal needs a previous permit for this business. Apply as New instead." }, values };
    previousPermitId = permit.id;
  }

  const { data: created, error } = await supabase
    .from("applications")
    .insert({
      business_id: businessId,
      applicant_id: profile.id,
      application_type: type,
      previous_permit_id: previousPermitId,
      gross_sales_declared: type === "renewal" ? business.gross_sales : null,
    })
    .select("id")
    .single();
  if (error || !created) return { error: "The application could not be started. Try again.", values };
  revalidatePath("/owner", "layout");
  redirect(`/owner/applications/${created.id}`);
}

// PK-10: renewals declare last year's gross sales, used for the business tax.
export async function saveGrossSales(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = field(form, "application_id");
  const raw = field(form, "gross_sales_declared").replace(/,/g, "");
  const amount = Number(raw);
  if (!raw || !Number.isFinite(amount) || amount < 0) return { errors: { gross_sales_declared: "Enter last year's gross sales in pesos, like 1200000." } };
  const supabase = await createClient();
  const { error } = await supabase.from("applications").update({ gross_sales_declared: amount }).eq("id", id).in("status", EDITABLE);
  if (error) return { error: "The gross sales could not be saved. Try again." };
  revalidatePath(`/owner/applications/${id}`);
  return { ok: true };
}

// PK-12: record a file the owner already uploaded to storage. Replaces an
// earlier upload for the same requirement.
export async function recordDocument(input: {
  applicationId: string; requirementId: string; path: string; fileName: string; fileType: string;
}): Promise<ActionState> {
  const profile = await getCurrentProfile();
  if (!profile) return { error: "Sign in again to upload." };
  if (!FILE_TYPES.includes(input.fileType)) return { error: "Upload a PDF, JPG or PNG file." };
  if (!input.path.startsWith(`${profile.id}/${input.applicationId}/`)) return { error: "The upload could not be recorded." };

  const supabase = await createClient();
  const { data: old } = await supabase
    .from("application_documents").select("id, file_path")
    .eq("application_id", input.applicationId).eq("requirement_id", input.requirementId).maybeSingle();
  if (old) {
    const { error: delError } = await supabase.from("application_documents").delete().eq("id", old.id);
    if (delError) return { error: "The earlier file could not be replaced. Try again." };
    if (old.file_path !== input.path) await supabase.storage.from("documents").remove([old.file_path]);
  }
  const { error } = await supabase.from("application_documents").insert({
    application_id: input.applicationId, requirement_id: input.requirementId,
    file_name: input.fileName, file_path: input.path, file_type: input.fileType,
  });
  if (error) {
    await supabase.storage.from("documents").remove([input.path]);
    return { error: "This application can't be changed now. Uploads are allowed while it is a draft or returned to you." };
  }
  revalidatePath(`/owner/applications/${input.applicationId}`);
  return { ok: true };
}

export async function removeDocument(form: FormData): Promise<void> {
  const id = field(form, "document_id");
  const appId = field(form, "application_id");
  const supabase = await createClient();
  const { data: doc } = await supabase.from("application_documents").select("file_path").eq("id", id).maybeSingle();
  const { error } = await supabase.from("application_documents").delete().eq("id", id);
  if (!error && doc) await supabase.storage.from("documents").remove([doc.file_path]);
  revalidatePath(`/owner/applications/${appId}`);
}

// PK-13: submit (or resubmit) the application. The database checks that every
// required document is uploaded and gives the application number.
export async function submitApplication(_prev: ActionState, form: FormData): Promise<ActionState> {
  const id = field(form, "application_id");
  const supabase = await createClient();
  const { data: app } = await supabase.from("applications").select("application_type, gross_sales_declared, status").eq("id", id).maybeSingle();
  if (!app) return { error: "This application was not found." };
  if (!EDITABLE.includes(app.status)) return { error: "This application was already submitted." };
  if (app.application_type === "renewal" && app.gross_sales_declared === null)
    return { error: "Enter last year's gross sales before submitting a renewal." };

  const { error } = await supabase.from("applications").update({ status: "submitted" }).eq("id", id);
  if (error) {
    // The database's business-rule messages are written for owners.
    return { error: error.code === "23514" || error.code === "42501" ? error.message : "The application could not be submitted. Try again." };
  }
  await emailNotifications(supabase, id);
  revalidatePath("/owner", "layout");
  redirect(`/owner/applications/${id}?submitted=1`);
}
