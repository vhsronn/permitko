"use server";

import { revalidatePath } from "next/cache";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type ReviewState = { error?: string; ok?: boolean };

function field(form: FormData, k: string) {
  const v = form.get(k);
  return typeof v === "string" ? v.trim() : "";
}

// The database's business-rule messages are written for the person acting.
function dbError(error: { code?: string; message: string }, fallback: string) {
  return error.code === "23514" || error.code === "42501" ? error.message : fallback;
}

async function adminClient() {
  const profile = await getCurrentProfile();
  if (!profile || profile.role !== "bplo_admin") return null;
  return createClient();
}

function refresh(id: string) {
  revalidatePath("/admin");
  revalidatePath(`/admin/applications/${id}`);
}

// PK-14: the admin opens a submitted application and starts checking its
// documents. SUBMITTED > UNDER_DOCUMENT_REVIEW.
export async function startReview(_prev: ReviewState, form: FormData): Promise<ReviewState> {
  const id = field(form, "application_id");
  const supabase = await adminClient();
  if (!supabase) return { error: "Only a BPLO admin can review applications." };
  const { data, error } = await supabase
    .from("applications").update({ status: "under_document_review" })
    .eq("id", id).eq("status", "submitted").select("id");
  if (error) return { error: dbError(error, "The review could not be started. Try again.") };
  if (!data?.length) return { error: "Someone else already started this review. The page shows its current status." };
  refresh(id);
  return { ok: true };
}

// PK-14: accept a document, or reject it with remarks for the owner.
export async function reviewDocument(_prev: ReviewState, form: FormData): Promise<ReviewState> {
  const id = field(form, "document_id");
  const appId = field(form, "application_id");
  const decision = field(form, "decision");
  const remarks = field(form, "remarks");
  if (decision !== "accepted" && decision !== "rejected") return { error: "Choose Accept or Reject." };
  if (decision === "rejected" && !remarks) return { error: "Say why the document is rejected, so the owner knows what to fix." };
  if (remarks.length > 500) return { error: "Keep the remarks under 500 characters." };

  const supabase = await adminClient();
  if (!supabase) return { error: "Only a BPLO admin can check documents." };
  const { error } = await supabase
    .from("application_documents")
    .update({ verification_status: decision, verifier_remarks: decision === "rejected" ? remarks : null })
    .eq("id", id).eq("application_id", appId);
  if (error) return { error: dbError(error, "The document could not be updated. Try again.") };
  refresh(appId);
  return { ok: true };
}

// PK-15: send the application to every active office that covers its
// business type. UNDER_DOCUMENT_REVIEW > FOR_OFFICE_REVIEW.
export async function forwardToOffices(_prev: ReviewState, form: FormData): Promise<ReviewState> {
  const id = field(form, "application_id");
  const supabase = await adminClient();
  if (!supabase) return { error: "Only a BPLO admin can forward applications." };
  const { error } = await supabase.rpc("forward_to_offices", { app: id });
  if (error) return { error: dbError(error, "The application could not be forwarded. Try again.") };
  refresh(id);
  return { ok: true };
}
