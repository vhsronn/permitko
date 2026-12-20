import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

// PK-32: the numbers in a report, as computed by report_summary in the database.
export type Row = { name: string; applications: number; released: number };
export type Report = {
  from: string; to: string; received: number; new: number; renewal: number;
  by_status: Record<string, number>; by_type: Row[]; by_barangay: Row[];
  collections: { total: number; payments: number; by_type: { name: string; amount: number; payments: number }[] };
  processing: { released: number; average_days: number | null; fastest_days: number | null; slowest_days: number | null };
};

export const STATUS_ORDER = ["submitted", "under_document_review", "for_office_review", "returned", "approved", "for_payment", "paid", "released"];

const ISO = /^\d{4}-\d{2}-\d{2}$/;

// The period from the URL, or this month so far (Manila time).
export function reportRange(sp: Record<string, string | string[] | undefined>) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
  const one = (k: string) => { const v = sp[k]; return (Array.isArray(v) ? v[0] : v) ?? ""; };
  const from = ISO.test(one("from")) ? one("from") : `${today.slice(0, 7)}-01`;
  const to = ISO.test(one("to")) ? one("to") : today;
  return { from, to, today };
}

export async function getReport(supabase: SupabaseClient, from: string, to: string): Promise<{ report: Report | null; error: string | null }> {
  const { data, error } = await supabase.rpc("report_summary", { date_from: from, date_to: to });
  if (error) return { report: null, error: error.code === "23514" || error.code === "42501" ? error.message : "The report could not be loaded. Try again." };
  return { report: data as Report, error: null };
}
