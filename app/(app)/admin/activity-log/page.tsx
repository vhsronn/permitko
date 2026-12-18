import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../_components/page-heading";
import { PageLoading } from "../../_components/page-loading";

export const metadata: Metadata = { title: "Activity log" };

const ACTIONS: Record<string, string> = { insert: "Added", update: "Changed", delete: "Removed", login: "Signed in" };

const ENTITIES: Record<string, string> = {
  fee_rates: "Fee rate",
  requirements: "Required document",
  reviewing_offices: "Reviewing office",
  payments: "Payment",
  permits: "Permit",
  profiles: "User account",
  session: "Account",
};

// The fields of the saved row that best name what was changed, in order.
const SUMMARY_FIELDS = ["office_name", "name", "fee_name", "full_name", "permit_no", "or_number", "role"];

type LogRow = {
  id: number;
  action: string;
  entity: string;
  entity_id: string | null;
  details: Record<string, unknown> | null;
  created_at: string;
  profiles: { full_name: string | null } | null;
};

function summary(details: Record<string, unknown> | null) {
  if (!details) return "-";
  for (const key of SUMMARY_FIELDS) {
    const value = details[key];
    if (typeof value === "string" && value) return value;
  }
  return "-";
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function ActivityLogContent({ searchParams }: { searchParams: PageProps<"/admin/activity-log">["searchParams"] }) {
  const sp = await searchParams;
  const action = one(sp.action);
  const entity = one(sp.entity);

  const supabase = await createClient();
  let query = supabase
    .from("audit_logs")
    .select("id, action, entity, entity_id, details, created_at, profiles(full_name)")
    .order("created_at", { ascending: false })
    .limit(100);
  if (action in ACTIONS) query = query.eq("action", action);
  if (entity in ENTITIES) query = query.eq("entity", entity);
  const { data } = await query;
  const rows = (data ?? []) as unknown as LogRow[];

  const selectClass = "rounded-[var(--radius-ui)] border border-line-field bg-surface px-3 py-2.5 text-[14px] text-ink outline-none focus-visible:border-accent";

  return (
    <>
      <PageHeading title="Activity log" subtitle="Every change to settings, payments, permits and user roles, newest first." />
      <form method="get" className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="action" className="text-[13px] font-medium text-ink">Action</label>
          <select id="action" name="action" defaultValue={action in ACTIONS ? action : ""} className={selectClass}>
            <option value="">All actions</option>
            {Object.entries(ACTIONS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="entity" className="text-[13px] font-medium text-ink">Record</label>
          <select id="entity" name="entity" defaultValue={entity in ENTITIES ? entity : ""} className={selectClass}>
            <option value="">All records</option>
            {Object.entries(ENTITIES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <button type="submit" className={buttonClass("primary")}>Filter</button>
        <Link href="/admin/activity-log" className={buttonClass("secondary", "no-underline")}>Clear</Link>
      </form>
      {rows.length > 0 ? (
        <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
          <table className="w-full text-left text-[14px]">
            <thead className="border-b border-line-strong text-[12px] text-ink-soft">
              <tr>
                <th className="px-4 py-2.5 font-medium">Date and time</th>
                <th className="px-4 py-2.5 font-medium">User</th>
                <th className="px-4 py-2.5 font-medium">Action</th>
                <th className="px-4 py-2.5 font-medium">Record</th>
                <th className="px-4 py-2.5 font-medium">Details</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-line first:border-t-0">
                  <td className="tabular px-4 py-3">{formatDateTime(r.created_at)}</td>
                  <td className="px-4 py-3">{r.profiles?.full_name || "System"}</td>
                  <td className="px-4 py-3">{ACTIONS[r.action] ?? r.action}</td>
                  <td className="px-4 py-3">{ENTITIES[r.entity] ?? r.entity}</td>
                  <td className="px-4 py-3 text-ink-soft">{summary(r.details)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-[var(--radius-ui)] border border-line bg-surface px-6 py-10">
          <p className="text-[14px] text-ink-soft">No activity matches these filters.</p>
        </div>
      )}
    </>
  );
}

export default function ActivityLogPage(props: PageProps<"/admin/activity-log">) {
  return (
    <Suspense fallback={<PageLoading title="Activity log" />}>
      <ActivityLogContent searchParams={props.searchParams} />
    </Suspense>
  );
}
