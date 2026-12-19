import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { getChecklist } from "@/lib/applications";
import { getCurrentProfile } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../../_components/page-heading";
import { PageLoading } from "../../../_components/page-loading";
import { ResultForm } from "./result-form";

export const metadata: Metadata = { title: "Inspection" };

const resultTone = { pending: "bg-info-bg text-info", approved: "bg-ok-bg text-ok", returned: "bg-bad-bg text-bad" } as const;
const resultLabel = { pending: "Waiting for inspection", approved: "Approved", returned: "Returned" } as const;

type App = {
  id: string; application_no: string; application_type: string; status: string; submitted_at: string;
  businesses: { business_name: string; trade_name: string | null; business_type: string; line_of_business: string | null; address: string; barangay: string; floor_area: number | null; number_of_employees: number | null } | null;
  profiles: { full_name: string | null; contact_number: string | null } | null;
};

async function InspectionContent({ params, searchParams }: {
  params: PageProps<"/office/inspections/[id]">["params"]; searchParams: PageProps<"/office/inspections/[id]">["searchParams"];
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const profile = await getCurrentProfile();
  if (!profile) return null; // signed out or deactivated: the layout redirects
  const supabase = await createClient();
  const { data: review } = await supabase
    .from("office_reviews")
    .select("id, result, remarks, inspection_date, reviewed_at, applications(id, application_no, application_type, status, submitted_at, businesses(business_name, trade_name, business_type, line_of_business, address, barangay, floor_area, number_of_employees), profiles!applications_applicant_id_fkey(full_name, contact_number))")
    .eq("id", id).maybeSingle();
  if (!review || !review.applications) notFound();

  const app = review.applications as unknown as App;
  const b = app.businesses!;
  const result = review.result as keyof typeof resultLabel;
  const open = app.status === "for_office_review";
  const checklist = await getChecklist(supabase, { id: app.id, application_type: app.application_type, business_type: b.business_type });
  const signed = await Promise.all(
    checklist.map(async (c) => c.document ? (await supabase.storage.from("documents").createSignedUrl(c.document.filePath, 600)).data?.signedUrl ?? null : null),
  );
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());

  const facts: [string, string][] = [
    ["Business name", b.business_name], ["Trade name", b.trade_name || "None"],
    ["Business type", b.business_type], ["Line of business", b.line_of_business || "Not given"],
    ["Address", `${b.address}, Brgy. ${b.barangay}`], ["Floor area", b.floor_area ? `${b.floor_area} sq m` : "Not given"],
    ["Employees", b.number_of_employees?.toString() ?? "Not given"],
    ["Owner", `${app.profiles?.full_name ?? "Not given"}${app.profiles?.contact_number ? `, ${app.profiles.contact_number}` : ""}`],
  ];

  return (
    <>
      <Link href={result === "pending" ? "/office" : "/office/completed"} className="text-[13px] font-semibold text-accent">
        ← {result === "pending" ? "Assigned inspections" : "Completed inspections"}
      </Link>
      <PageHeading
        title={b.business_name}
        subtitle={`${app.application_no} · ${app.application_type === "new" ? "New business permit" : "Permit renewal"} · Forwarded to ${profile.officeName ?? "your office"}`}
      >
        <span className={`inline-flex rounded-[3px] px-2.5 py-1 text-[12px] font-semibold ${resultTone[result]}`}>{resultLabel[result]}</span>
      </PageHeading>

      {sp.saved ? <Alert tone="ok" title="Result saved.">The BPLO sees it right away. You can still change it until the BPLO decides.</Alert> : null}

      <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-4 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
            <h2 className="text-[19px] font-semibold">Business to inspect</h2>
            <dl className="grid gap-x-6 gap-y-3 text-[14px] sm:grid-cols-2">
              {facts.map(([k, v]) => (
                <div key={k} className="flex flex-col gap-0.5"><dt className="text-[12px] text-ink-soft">{k}</dt><dd className="font-medium">{v}</dd></div>
              ))}
            </dl>
          </section>
          <section className="flex flex-col gap-3 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
            <h2 className="text-[19px] font-semibold">Documents</h2>
            <ul className="flex flex-col gap-2 text-[14px]">
              {checklist.filter((c) => c.document).map((c) => (
                <li key={c.requirementId} className="flex flex-col">
                  <span className="text-[12px] text-ink-soft">{c.name}</span>
                  {signed[checklist.indexOf(c)]
                    ? <a href={signed[checklist.indexOf(c)]!} target="_blank" rel="noreferrer" className="text-accent">{c.document!.fileName}</a>
                    : c.document!.fileName}
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className="flex flex-col gap-4 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
          <h2 className="text-[19px] font-semibold">Inspection result</h2>
          {open ? (
            <ResultForm
              reviewId={review.id} today={today}
              initial={{ result: result === "pending" ? "" : result, inspection_date: review.inspection_date ?? today, remarks: review.remarks ?? "" }}
            />
          ) : (
            <div className="flex flex-col gap-2 text-[14px]">
              <p><span className="font-semibold">{resultLabel[result]}</span>{review.inspection_date ? `, inspected ${formatDate(review.inspection_date)}` : ""}</p>
              {review.remarks ? <p>{review.remarks}</p> : null}
              <p className="text-[13px] text-ink-soft">The BPLO has already acted on this application, so the result can no longer be changed.</p>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

export default function InspectionPage(props: PageProps<"/office/inspections/[id]">) {
  return (
    <Suspense fallback={<PageLoading title="Inspection" />}>
      <InspectionContent params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
