import Link from "next/link";
import { StatusChip } from "@/components/ui/status-chip";
import { formatDate } from "@/lib/format";

export type AppRow = {
  id: string; application_no: string | null; application_type: string; status: string; submitted_at: string | null;
  businesses: { business_name: string } | null;
};

export function ApplicationsTable({ apps }: { apps: AppRow[] }) {
  return (
    <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
      <table className="w-full text-left text-[14px]">
        <thead className="border-b border-line-strong text-[12px] text-ink-soft">
          <tr><th className="px-4 py-2.5 font-medium">Application no.</th><th className="px-4 py-2.5 font-medium">Business</th><th className="px-4 py-2.5 font-medium">Type</th><th className="px-4 py-2.5 font-medium">Submitted</th><th className="px-4 py-2.5 font-medium">Status</th></tr>
        </thead>
        <tbody>
          {apps.map((a) => (
            <tr key={a.id} className="border-t border-line first:border-t-0">
              <td className="tabular px-4 py-3 font-semibold">
                <Link href={`/owner/applications/${a.id}`} className="text-accent">{a.application_no ?? "Draft"}</Link>
              </td>
              <td className="px-4 py-3">{a.businesses?.business_name}</td>
              <td className="px-4 py-3">{a.application_type === "new" ? "New" : "Renewal"}</td>
              <td className="px-4 py-3">{formatDate(a.submitted_at)}</td>
              <td className="px-4 py-3"><StatusChip status={a.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const APP_ROW_COLUMNS = "id, application_no, application_type, status, submitted_at, businesses(business_name)";
