import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AssessmentTable } from "@/components/assessment-table";
import { Alert } from "@/components/ui/alert";
import { StatusChip } from "@/components/ui/status-chip";
import { EDITABLE, getChecklist } from "@/lib/applications";
import { peso, toAssessment } from "@/lib/assessment";
import { getCurrentProfile } from "@/lib/auth";
import { formatDate, formatDateTime, statusLabel } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../../_components/page-heading";
import { PageLoading } from "../../../_components/page-loading";
import { removeDocument } from "../actions";
import { HowToPay } from "../../payments/how-to-pay";
import { GrossSalesForm } from "./gross-sales-form";
import { SubmitForm } from "./submit-form";
import { UploadControl } from "./upload-control";

export const metadata: Metadata = { title: "Application" };

const docTone = { pending: "text-ink-soft", accepted: "text-ok", rejected: "text-bad" } as const;
const docLabel = { pending: "Uploaded", accepted: "Accepted", rejected: "Rejected" } as const;

async function ApplicationContent({ params, searchParams }: {
  params: PageProps<"/owner/applications/[id]">["params"]; searchParams: PageProps<"/owner/applications/[id]">["searchParams"];
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const profile = await getCurrentProfile();
  if (!profile) return null; // signed out or deactivated: the layout redirects
  const supabase = await createClient();
  const { data: app } = await supabase
    .from("applications")
    .select("id, application_no, application_type, status, remarks, submitted_at, gross_sales_declared, business_id, businesses(business_name, business_type, barangay, address), permits!applications_previous_permit_id_fkey(permit_no, expiry_date)")
    .eq("id", id).maybeSingle();
  if (!app) notFound();

  const business = app.businesses as unknown as { business_name: string; business_type: string; barangay: string; address: string };
  const previous = app.permits as unknown as { permit_no: string; expiry_date: string } | null;
  const checklist = await getChecklist(supabase, { id: app.id, application_type: app.application_type, business_type: business.business_type });
  const { data: historyData } = await supabase
    .from("status_history")
    .select("id, old_status, new_status, remarks, changed_at")
    .eq("application_id", id)
    .order("changed_at", { ascending: false });
  const history = (historyData ?? []) as { id: number; old_status: string | null; new_status: string; remarks: string | null; changed_at: string }[];
  const [{ data: assessmentRow }, { data: payment }, { data: permit }] = await Promise.all([
    supabase.from("assessments").select("breakdown, total_amount, computed_at").eq("application_id", id).maybeSingle(),
    supabase.from("payments").select("or_number, amount_paid, payment_date, receipts(id, receipt_no)").eq("application_id", id).maybeSingle(),
    supabase.from("permits").select("id, permit_no, reference_no, expiry_date").eq("application_id", id).maybeSingle(),
  ]);
  const receipt = payment?.receipts as unknown as { id: string; receipt_no: string } | null;
  const receiptNo = receipt?.receipt_no;
  const assessment = toAssessment(assessmentRow);
  const editable = EDITABLE.includes(app.status);
  const missing = checklist.filter((c) => c.required && !c.document).length;
  const rejected = checklist.filter((c) => c.document?.status === "rejected").length;
  const signed = await Promise.all(
    checklist.map(async (c) => c.document ? (await supabase.storage.from("documents").createSignedUrl(c.document.filePath, 600)).data?.signedUrl ?? null : null),
  );

  return (
    <>
      <PageHeading
        title={app.application_no ?? "Draft application"}
        subtitle={`${business.business_name}, ${app.application_type === "new" ? "new business permit" : "permit renewal"}`}
      >
        <StatusChip status={app.status} />
      </PageHeading>

      {sp.submitted ? <Alert tone="ok" title={`Submitted. Your application number is ${app.application_no}.`}>The BPLO checks your documents next. You will get a notification when the status changes.</Alert> : null}
      {sp.existing ? <Alert tone="info" title="This business already has an open application.">Continue this one. A business can have one open application at a time.</Alert> : null}
      {app.status === "returned" ? (
        <Alert tone="bad" title="Returned to you">{app.remarks} Fix it below, then resubmit. Your application keeps the same number.</Alert>
      ) : null}

      {assessment && app.status === "for_payment" ? (
        <section className="flex flex-col gap-4 rounded-[var(--radius-ui)] border border-accent bg-surface p-5">
          <div className="flex flex-col gap-1">
            <h2 className="text-[19px] font-semibold">Approved. Your fees are ready to pay.</h2>
            <p className="text-[13px] text-ink-soft">Your permit is released once the BPLO records your payment.</p>
          </div>
          <AssessmentTable assessment={assessment} />
          <HowToPay applicationNo={app.application_no!} />
        </section>
      ) : null}

      {permit ? (
        <section className="flex flex-col gap-1 rounded-[var(--radius-ui)] border border-accent bg-surface p-5">
          <h2 className="text-[19px] font-semibold">Your permit is released</h2>
          <p className="text-[14px]">
            Permit <span className="tabular font-semibold">{permit.permit_no}</span>, valid until {formatDate(permit.expiry_date)}. Reference number <span className="tabular">{permit.reference_no}</span>.
          </p>
          <Link href={`/owner/permits/${permit.id}`} className="mt-1 text-[14px] font-semibold text-accent">View and print your permit</Link>
        </section>
      ) : null}
      {payment ? (
        <section className="flex flex-col gap-1 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
          <h2 className="text-[19px] font-semibold">Paid</h2>
          <p className="text-[14px]">
            {peso(Number(payment.amount_paid))} paid on {formatDate(payment.payment_date)}, official receipt <span className="tabular font-semibold">{payment.or_number}</span>
            {receiptNo ? <>. PermitKo receipt <span className="tabular font-semibold">{receiptNo}</span></> : null}.
          </p>
          {app.status === "paid" ? <p className="text-[13px] text-ink-soft">The BPLO releases your permit next. You get a notification when it is ready.</p> : null}
          {receipt ? <Link href={`/owner/receipts/${receipt.id}`} className="mt-1 text-[14px] font-semibold text-accent">View and print the receipt</Link> : null}
        </section>
      ) : null}

      <section className="grid gap-4 rounded-[var(--radius-ui)] border border-line bg-surface p-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1">
          <h2 className="text-[19px] font-semibold">Business</h2>
          <p className="text-[14px]">{business.business_name}</p>
          <p className="text-[13px] text-ink-soft">{business.business_type}. {business.address}, Brgy. {business.barangay}</p>
          {editable ? <Link href={`/owner/businesses/${app.business_id}`} className="mt-1 text-[13px] font-semibold text-accent">Edit business details</Link> : null}
        </div>
        <div className="flex flex-col gap-1">
          <h2 className="text-[19px] font-semibold">Status</h2>
          <p className="text-[14px]">{statusLabel(app.status)}</p>
          <p className="text-[13px] text-ink-soft">{app.submitted_at ? `Submitted ${formatDate(app.submitted_at)}` : "Not submitted yet. Your progress is saved as a draft."}</p>
        </div>
      </section>

      {app.application_type === "renewal" ? (
        <section className="flex flex-col gap-3 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
          <h2 className="text-[19px] font-semibold">Renewal details</h2>
          <p className="text-[14px] text-ink-soft">
            Renewing permit <span className="tabular font-semibold text-ink">{previous?.permit_no}</span>
            {previous ? `, valid until ${formatDate(previous.expiry_date)}` : ""}.
          </p>
          {editable ? <GrossSalesForm applicationId={app.id} value={app.gross_sales_declared} /> : (
            <p className="text-[14px]">Gross sales declared: PHP {Number(app.gross_sales_declared ?? 0).toLocaleString("en-PH")}</p>
          )}
        </section>
      ) : null}

      <section className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-[21px] font-semibold">Requirements</h2>
          <p className="text-[13px] text-ink-soft">For a {app.application_type === "new" ? "new" : "renewal"} {business.business_type.toLowerCase()} business. PDF, JPG or PNG, up to 10 MB each.</p>
        </div>
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-[var(--radius-ui)] border border-line bg-surface">
          {checklist.map((c, i) => (
            <li key={c.requirementId} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p className="font-semibold">{c.name}{c.required ? "" : <span className="font-normal text-ink-soft"> (optional)</span>}</p>
                {c.description ? <p className="text-[13px] text-ink-soft">{c.description}</p> : null}
                {c.document ? (
                  <p className="text-[13px]">
                    <span className={`font-semibold ${docTone[c.document.status]}`}>{docLabel[c.document.status]}</span>
                    {": "}
                    {signed[i] ? <a href={signed[i]!} target="_blank" rel="noreferrer" className="text-accent">{c.document.fileName}</a> : c.document.fileName}
                    {c.document.remarks ? <span className="text-bad">. {c.document.remarks}</span> : null}
                  </p>
                ) : (
                  <p className="text-[13px] font-semibold text-warn">{c.required ? "Missing" : "Not uploaded"}</p>
                )}
              </div>
              {editable ? (
                <div className="flex items-start gap-2">
                  {c.document ? (
                    <form action={removeDocument}>
                      <input type="hidden" name="document_id" value={c.document.id} />
                      <input type="hidden" name="application_id" value={app.id} />
                      <button type="submit" className="px-2 py-2 text-[13px] font-medium text-ink-soft hover:text-bad">Remove</button>
                    </form>
                  ) : null}
                  <UploadControl applicationId={app.id} requirementId={c.requirementId} ownerId={profile.id} label={c.name} replace={Boolean(c.document)} />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      {editable ? <SubmitForm applicationId={app.id} missing={missing} rejected={rejected} resubmit={app.status === "returned"} /> : null}

      <section className="flex flex-col gap-3 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
        <h2 className="text-[19px] font-semibold">Status history</h2>
        {history.length > 0 ? (
          <ol className="flex flex-col">
            {history.map((h, i) => (
              <li key={h.id} className="relative flex gap-4 pb-5 last:pb-0">
                {i < history.length - 1 ? <span aria-hidden="true" className="absolute left-[5px] top-4 bottom-0 w-px bg-line-strong" /> : null}
                <span aria-hidden="true" className="relative mt-1.5 size-[11px] shrink-0 rounded-full border-2 border-accent bg-surface" />
                <div className="flex min-w-0 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <StatusChip status={h.new_status} />
                    <time dateTime={h.changed_at} className="tabular text-[13px] text-ink-soft">{formatDateTime(h.changed_at)}</time>
                  </div>
                  {h.remarks ? <p className="text-[13px] text-muted">{h.remarks}</p> : null}
                </div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-[14px] text-ink-soft">No status changes yet.</p>
        )}
      </section>
    </>
  );
}

export default function ApplicationPage(props: PageProps<"/owner/applications/[id]">) {
  return (
    <Suspense fallback={<PageLoading title="Application" />}>
      <ApplicationContent params={props.params} searchParams={props.searchParams} />
    </Suspense>
  );
}
