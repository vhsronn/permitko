import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { toAssessment, type Assessment } from "./assessment";

// PK-26: the data on a printed permit and receipt. Row level security decides
// who can load them: the owner of the business, or a BPLO admin.

export type PermitDoc = {
  id: string; permitNo: string; referenceNo: string; issueDate: string; expiryDate: string; active: boolean;
  applicationNo: string | null; applicationType: string | null;
  business: { name: string; tradeName: string | null; type: string; line: string | null; address: string; barangay: string };
  ownerName: string;
};

export async function getPermit(supabase: SupabaseClient, id: string): Promise<PermitDoc | null> {
  const { data } = await supabase
    .from("permits")
    .select("id, permit_no, reference_no, issue_date, expiry_date, status, applications!permits_application_id_fkey(application_no, application_type), businesses(business_name, trade_name, business_type, line_of_business, address, barangay, profiles(full_name))")
    .eq("id", id).maybeSingle();
  if (!data) return null;
  const b = data.businesses as unknown as { business_name: string; trade_name: string | null; business_type: string; line_of_business: string | null; address: string; barangay: string; profiles: { full_name: string | null } | null };
  const a = data.applications as unknown as { application_no: string; application_type: string } | null;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
  return {
    id: data.id, permitNo: data.permit_no, referenceNo: data.reference_no, issueDate: data.issue_date, expiryDate: data.expiry_date,
    active: data.status === "active" && data.expiry_date >= today,
    applicationNo: a?.application_no ?? null, applicationType: a?.application_type ?? null,
    business: { name: b.business_name, tradeName: b.trade_name, type: b.business_type, line: b.line_of_business, address: b.address, barangay: b.barangay },
    ownerName: b.profiles?.full_name ?? "",
  };
}

export type ReceiptDoc = {
  id: string; receiptNo: string; issuedAt: string;
  orNumber: string; amount: number; paymentDate: string; channel: string; recordedBy: string | null;
  applicationNo: string; businessName: string; ownerName: string;
  assessment: Assessment | null;
};

export async function getReceipt(supabase: SupabaseClient, id: string): Promise<ReceiptDoc | null> {
  const { data } = await supabase
    .from("receipts")
    .select("id, receipt_no, issued_at, payments(or_number, amount_paid, payment_date, payment_channel, profiles(full_name), applications(application_no, assessments(breakdown, total_amount, computed_at), businesses(business_name), profiles!applications_applicant_id_fkey(full_name)))")
    .eq("id", id).maybeSingle();
  if (!data?.payments) return null;
  const p = data.payments as unknown as {
    or_number: string; amount_paid: number; payment_date: string; payment_channel: string; profiles: { full_name: string | null } | null;
    applications: { application_no: string; assessments: { breakdown: unknown; total_amount: number; computed_at: string } | null; businesses: { business_name: string } | null; profiles: { full_name: string | null } | null } | null;
  };
  return {
    id: data.id, receiptNo: data.receipt_no, issuedAt: data.issued_at,
    orNumber: p.or_number, amount: Number(p.amount_paid), paymentDate: p.payment_date, channel: p.payment_channel,
    recordedBy: p.profiles?.full_name ?? null,
    applicationNo: p.applications?.application_no ?? "", businessName: p.applications?.businesses?.business_name ?? "",
    ownerName: p.applications?.profiles?.full_name ?? "",
    assessment: toAssessment(p.applications?.assessments ?? null),
  };
}
