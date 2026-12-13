import type { Metadata } from "next";
import { Suspense } from "react";
import { StatusChip } from "@/components/ui/status-chip";
import { getCurrentProfile } from "@/lib/auth";
import { formatDate, greeting } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../_components/page-heading";
import { PageLoading } from "../_components/page-loading";

export const metadata: Metadata = { title: "Dashboard" };

async function OwnerHomeContent() {
  const profile = (await getCurrentProfile())!;
  const supabase = await createClient();
  const { data: apps } = await supabase
    .from("applications")
    .select("id, application_no, application_type, status, submitted_at, businesses(business_name)")
    .order("created_at", { ascending: false });
  const firstName = profile.fullName.split(" ")[0] || "there";
  const now = new Date();

  return (
    <>
      <PageHeading title={`${greeting(now)}, ${firstName}`} subtitle="Your permit applications and their status." />
      <section className="flex flex-col gap-3">
        <h2 className="text-[21px] font-semibold">Applications</h2>
        {apps && apps.length > 0 ? (
          <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
            <table className="w-full text-left text-[14px]">
              <thead className="border-b border-line-strong text-[12px] text-ink-soft">
                <tr><th className="px-4 py-2.5 font-medium">Application no.</th><th className="px-4 py-2.5 font-medium">Business</th><th className="px-4 py-2.5 font-medium">Type</th><th className="px-4 py-2.5 font-medium">Submitted</th><th className="px-4 py-2.5 font-medium">Status</th></tr>
              </thead>
              <tbody>
                {apps.map((a) => (
                  <tr key={a.id} className="border-t border-line first:border-t-0">
                    <td className="tabular px-4 py-3 font-semibold">{a.application_no ?? "Draft"}</td>
                    <td className="px-4 py-3">{(a.businesses as unknown as { business_name: string } | null)?.business_name}</td>
                    <td className="px-4 py-3">{a.application_type === "new" ? "New" : "Renewal"}</td>
                    <td className="px-4 py-3">{formatDate(a.submitted_at)}</td>
                    <td className="px-4 py-3"><StatusChip status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-[var(--radius-ui)] border border-line bg-surface px-6 py-10">
            <p className="font-display text-[19px] font-semibold">No applications yet</p>
            <p className="mt-1 max-w-[56ch] text-[14px] text-ink-soft">
              Once business profiles and the application form are ready, your applications and their status will show here.
            </p>
          </div>
        )}
      </section>
    </>
  );
}

export default function OwnerHome() {
  return (
    <Suspense fallback={<PageLoading title="Dashboard" />}>
      <OwnerHomeContent />
    </Suspense>
  );
}
