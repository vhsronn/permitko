const STATUS_LABEL: Record<string, string> = {
  draft: "Draft", submitted: "Submitted", under_document_review: "Under document review",
  for_office_review: "For office review", returned: "Returned", approved: "Approved",
  for_payment: "For payment", paid: "Paid", released: "Released",
};
export const statusLabel = (s: string) => STATUS_LABEL[s] ?? s;

export function statusTone(s: string): "ok" | "warn" | "bad" | "info" | "neutral" {
  if (s === "returned") return "bad";
  if (s === "for_payment") return "warn";
  if (s === "approved" || s === "paid" || s === "released") return "ok";
  if (s === "draft") return "neutral";
  return "info";
}

const DATE = new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", year: "numeric", timeZone: "Asia/Manila" });
export const formatDate = (iso: string | null) => (iso ? DATE.format(new Date(iso)) : "Not submitted");

export function greeting(now: Date) {
  const hour = Number(new Intl.DateTimeFormat("en-PH", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Manila" }).format(now));
  return hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
}

const DATE_TIME = new Intl.DateTimeFormat("en-PH", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Manila" });
export const formatDateTime = (iso: string) => DATE_TIME.format(new Date(iso));
