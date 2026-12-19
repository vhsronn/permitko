import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Alert } from "@/components/ui/alert";
import { StatusChip } from "@/components/ui/status-chip";
import { getChecklist } from "@/lib/applications";
import { formatDate } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { PageHeading } from "../../../_components/page-heading";
import { PageLoading } from "../../../_components/page-loading";
import { AssessmentTable } from "@/components/assessment-table";
import { peso, toAssessment } from "@/lib/assessment";
import { AssessPanel } from "./assess-panel";
import { DecisionPanel } from "./decision-panel";
import { PaymentForm } from "./payment-form";
import { ReleasePanel } from "./release-panel";
import { DocumentDecision } from "./document-decision";
import { ForwardPanel } from "./forward-panel";
import { StartReview } from "./start-review";

export const metadata: Metadata = { title: "Review application" };

const docTone = { pending: "bg-info-bg text-info", accepted: "bg-ok-bg text-ok", rejected: "bg-bad-bg text-bad" } as const;
const docLabel = { pending: "Waiting for check", accepted: "Accepted", rejected: "Rejected" } as const;
const resultTone = { pending: "bg-info-bg text-info", approved: "bg-ok-bg text-ok", returned: "bg-bad-bg text-bad" } as const;
const resultLabel = { pending: "Waiting for inspection", approved: "Approved", returned: "Returned" } as const;
type Review = { id: string; result: "pending" | "approved" | "returned"; remarks: string | null; inspection_date: string | null; reviewed_at: string | null; reviewing_offices: { office_name: string } | null };
const pesoOrNone = (n: number | null) => (n === null ? "Not given" : peso(Number(n)));

type Business = {
  business_name: string; trade_name: string | null; business_type: string; line_of_business: string | null;
  address: string; barangay: string; tin: string | null; dti_sec_number: string | null;
  capital_investment: number | null; gross_sales: number | null; number_of_employees: number | null;
};
type Owner = { full_name: string | null; contact_number: string | null; address: string | null; valid_id_type: string | null; valid_id_number: string | null };

function Facts({ items }: { items: [string, string][] }) {
  return (
    <dl className="grid gap-x-6 gap-y-3 text-[14px] sm:grid-cols-2">
      {items.map(([k, v]) => (
        <div key={k} className="flex flex-col gap-0.5">
          <dt className="text-[12px] text-ink-soft">{k}</dt>
          <dd className="font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

async function ReviewContent({ params }: { params: PageProps<"/admin/applications/[id]">["params"] }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: app } = await supabase
    .from("applications")
    .select("id, application_no, application_type, status, remarks, submitted_at, gross_sales_declared, businesses(business_name, trade_name, business_type, line_of_business, address, barangay, tin, dti_sec_number, capital_investment, gross_sales, number_of_employees), profiles!applications_applicant_id_fkey(full_name, contact_number, address, valid_id_type, valid_id_number)")
    .eq("id", id).neq("status", "draft").maybeSingle();
  if (!app) notFound();

  const b = app.businesses as unknown as Business;
  const owner = app.profiles as unknown as Owner;
  const checklist = await getChecklist(supabase, { id: app.id, application_type: app.application_type, business_type: b.business_type });
  const uploaded = checklist.filter((c) => c.document);
  const accepted = uploaded.filter((c) => c.document!.status === "accepted").length;
  const rejected = uploaded.filter((c) => c.document!.status === "rejected").length;
  const checking = app.status === "under_document_review";
  const [{ data: offices }, { data: blocker }, { data: reviewRows }, { data: assessmentRow }, { data: payment }, { data: permit }] = await Promise.all([
    checking ? supabase.rpc("applicable_offices", { app: app.id }) : Promise.resolve({ data: null }),
    checking ? supabase.rpc("forwarding_blocker", { app: app.id }) : Promise.resolve({ data: null }),
    supabase.from("office_reviews").select("id, result, remarks, inspection_date, reviewed_at, reviewing_offices(office_name)").eq("application_id", app.id),
    supabase.from("assessments").select("breakdown, total_amount, computed_at").eq("application_id", app.id).maybeSingle(),
    supabase.from("payments").select("or_number, amount_paid, payment_date, payment_channel, recorded_at, profiles(full_name), receipts(id, receipt_no)").eq("application_id", app.id).maybeSingle(),
    supabase.from("permits").select("id, permit_no, reference_no, issue_date, expiry_date").eq("application_id", app.id).maybeSingle(),
  ]);
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());
  const recorder = (payment?.profiles as unknown as { full_name: string | null } | null)?.full_name;
  const receipt = payment?.receipts as unknown as { id: string; receipt_no: string } | null;
  const receiptNo = receipt?.receipt_no;
  const assessment = toAssessment(assessmentRow);
  const reviews = ((reviewRows ?? []) as unknown as Review[]).sort((x, y) => (x.reviewing_offices?.office_name ?? "").localeCompare(y.reviewing_offices?.office_name ?? ""));
  const done = reviews.filter((r) => r.result !== "pending").length;
  const officeReturned = reviews.filter((r) => r.result === "returned");
  const deciding = checking || app.status === "for_office_review";
  const allApproved = reviews.length > 0 && reviews.every((r) => r.result === "approved");
  const approveNote = allApproved
    ? "Every reviewing office approved. Approving computes the fees from this year's rates and asks the owner to pay."
    : officeReturned.length
      ? "An office returned this application, so it cannot be approved. Return it to the owner with remarks."
      : `Approve once every office has recorded its result. ${reviews.length - done} still ${reviews.length - done === 1 ? "has" : "have"} not.`;
  const suggestedRemarks = [
    ...checklist.filter((c) => c.document?.status === "rejected").map((c) => `${c.name}: ${c.document!.remarks}`),
    ...officeReturned.map((r) => `${r.reviewing_offices?.office_name}: ${r.remarks}`),
  ].join("\n");
  const signed = await Promise.all(
    checklist.map(async (c) => c.document ? (await supabase.storage.from("documents").createSignedUrl(c.document.filePath, 600)).data?.signedUrl ?? null : null),
  );

  return (
    <>
      <Link href="/admin" className="text-[13px] font-semibold text-accent">← Application queue</Link>
      <PageHeading
        title={`Review ${app.application_no}`}
        subtitle={`${b.business_name} · ${app.application_type === "new" ? "New business permit" : "Permit renewal"} · Submitted ${formatDate(app.submitted_at)}`}
      >
        <StatusChip status={app.status} />
      </PageHeading>

      {app.status === "returned" ? <Alert tone="bad" title="Returned to the owner">{app.remarks}</Alert> : null}
      {app.remarks && (app.status === "submitted" || app.status === "under_document_review" || app.status === "for_office_review") ? (
        <Alert tone="info" title="Resubmitted after a return">It was returned with these remarks: {app.remarks}</Alert>
      ) : null}
      {app.status === "approved" ? <AssessPanel applicationId={app.id} /> : null}
      {assessment ? (
        <section className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="text-[21px] font-semibold">Assessed fees</h2>
            <p className="text-[13px] text-ink-soft">{app.status === "for_payment" ? "Approved. Waiting for the owner to pay at the City Treasurer's Office." : "Computed from the fee rates when the application was approved."}</p>
          </div>
          <AssessmentTable assessment={assessment} />
        </section>
      ) : null}
      {assessment && app.status === "for_payment" && !payment ? <PaymentForm applicationId={app.id} total={assessment.total} today={today} /> : null}
      {app.status === "paid" ? <ReleasePanel applicationId={app.id} year={Number(today.slice(0, 4))} /> : null}
      {permit ? (
        <section className="flex flex-col gap-3 rounded-[var(--radius-ui)] border border-accent bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[19px] font-semibold">Permit released</h2>
            <Link href={`/admin/permits/${permit.id}`} className="text-[14px] font-semibold text-accent">View and print the permit</Link>
          </div>
          <dl className="grid gap-x-6 gap-y-3 text-[14px] sm:grid-cols-4">
            <div className="flex flex-col gap-0.5"><dt className="text-[12px] text-ink-soft">Permit number</dt><dd className="tabular font-medium">{permit.permit_no}</dd></div>
            <div className="flex flex-col gap-0.5"><dt className="text-[12px] text-ink-soft">Reference number</dt><dd className="tabular font-medium">{permit.reference_no}</dd></div>
            <div className="flex flex-col gap-0.5"><dt className="text-[12px] text-ink-soft">Issued</dt><dd className="font-medium">{formatDate(permit.issue_date)}</dd></div>
            <div className="flex flex-col gap-0.5"><dt className="text-[12px] text-ink-soft">Valid until</dt><dd className="font-medium">{formatDate(permit.expiry_date)}</dd></div>
          </dl>
        </section>
      ) : null}
      {payment ? (
        <section className="flex flex-col gap-3 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[19px] font-semibold">Payment recorded{receiptNo ? <span className="tabular font-normal text-ink-soft"> · Receipt {receiptNo}</span> : null}</h2>
            {receipt ? <Link href={`/admin/receipts/${receipt.id}`} className="text-[14px] font-semibold text-accent">View and print the receipt</Link> : null}
          </div>
          <dl className="grid gap-x-6 gap-y-3 text-[14px] sm:grid-cols-4">
            <div className="flex flex-col gap-0.5"><dt className="text-[12px] text-ink-soft">OR number</dt><dd className="tabular font-medium">{payment.or_number}</dd></div>
            <div className="flex flex-col gap-0.5"><dt className="text-[12px] text-ink-soft">Amount</dt><dd className="tabular font-medium">{peso(Number(payment.amount_paid))}</dd></div>
            <div className="flex flex-col gap-0.5"><dt className="text-[12px] text-ink-soft">Paid on</dt><dd className="font-medium">{formatDate(payment.payment_date)} at {payment.payment_channel}</dd></div>
            <div className="flex flex-col gap-0.5"><dt className="text-[12px] text-ink-soft">Recorded by</dt><dd className="font-medium">{recorder ?? "BPLO admin"}</dd></div>
          </dl>
        </section>
      ) : null}
      {app.status === "submitted" ? <StartReview applicationId={app.id} /> : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="flex flex-col gap-4 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
          <h2 className="text-[19px] font-semibold">Business</h2>
          <Facts items={[
            ["Business name", b.business_name], ["Trade name", b.trade_name || "None"],
            ["Business type", b.business_type], ["Line of business", b.line_of_business || "Not given"],
            ["Address", `${b.address}, Brgy. ${b.barangay}`], ["TIN", b.tin || "Not given"],
            ["DTI / SEC / CDA no.", b.dti_sec_number || "Not given"], ["Employees", b.number_of_employees?.toString() ?? "Not given"],
            app.application_type === "renewal"
              ? ["Gross sales declared", pesoOrNone(app.gross_sales_declared)]
              : ["Capital investment", pesoOrNone(b.capital_investment)],
          ]} />
        </section>
        <section className="flex flex-col gap-4 rounded-[var(--radius-ui)] border border-line bg-surface p-5">
          <h2 className="text-[19px] font-semibold">Owner</h2>
          <Facts items={[
            ["Name", owner?.full_name || "Not given"], ["Contact number", owner?.contact_number || "Not given"],
            ["Home address", owner?.address || "Not given"],
            ["Valid ID", owner?.valid_id_type ? `${owner.valid_id_type}${owner.valid_id_number ? `, ${owner.valid_id_number}` : ""}` : "Not given"],
          ]} />
        </section>
      </div>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div className="flex flex-col gap-1">
            <h2 className="text-[21px] font-semibold">Documents</h2>
            <p className="text-[13px] text-ink-soft">
              {accepted} of {checklist.length} accepted{rejected ? `, ${rejected} rejected` : ""}.
              {checking ? " Open each file, then accept it or reject it with a reason." : ""}
            </p>
          </div>
        </div>
        <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-[var(--radius-ui)] border border-line bg-surface">
          {checklist.map((c, i) => (
            <li key={c.requirementId} className="flex flex-wrap items-start justify-between gap-4 px-5 py-4">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="font-semibold">{c.name}{c.required ? "" : <span className="font-normal text-ink-soft"> (optional)</span>}</p>
                {c.document ? (
                  <>
                    <p className="text-[13px]">
                      {signed[i] ? <a href={signed[i]!} target="_blank" rel="noreferrer" className="text-accent">{c.document.fileName}</a> : c.document.fileName}
                    </p>
                    <p>
                      <span className={`inline-flex rounded-[3px] px-2 py-0.5 text-[12px] font-semibold ${docTone[c.document.status]}`}>{docLabel[c.document.status]}</span>
                      {c.document.remarks ? <span className="ml-2 text-[13px] text-bad">{c.document.remarks}</span> : null}
                    </p>
                  </>
                ) : (
                  <p className="text-[13px] font-semibold text-warn">{c.required ? "Not uploaded" : "Not uploaded (optional)"}</p>
                )}
              </div>
              {checking && c.document ? (
                <DocumentDecision
                  key={`${c.document.id}-${c.document.status}`}
                  applicationId={app.id} documentId={c.document.id} label={c.name} status={c.document.status}
                />
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      {checking ? (
        <ForwardPanel
          applicationId={app.id}
          offices={((offices ?? []) as { office_name: string }[]).map((o) => o.office_name)}
          blocker={(blocker as string | null) ?? null}
        />
      ) : null}

      {reviews.length && app.status !== "under_document_review" ? (
        <section className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <h2 className="text-[21px] font-semibold">Reviewing offices</h2>
            <p className="text-[13px] text-ink-soft">{done} of {reviews.length} offices have recorded their result.</p>
          </div>
          <ul className="flex flex-col divide-y divide-line overflow-hidden rounded-[var(--radius-ui)] border border-line bg-surface">
            {reviews.map((r) => (
              <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="font-semibold">{r.reviewing_offices?.office_name}</p>
                  {r.remarks ? <p className="text-[13px]">{r.remarks}</p> : null}
                  {r.inspection_date ? <p className="text-[12px] text-ink-soft">Inspected {formatDate(r.inspection_date)}</p> : null}
                </div>
                <span className={`inline-flex rounded-[3px] px-2 py-0.5 text-[12px] font-semibold ${resultTone[r.result]}`}>{resultLabel[r.result]}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {deciding ? (
        <DecisionPanel
          applicationId={app.id}
          canApprove={app.status === "for_office_review" ? allApproved : null}
          approveNote={approveNote}
          suggestedRemarks={suggestedRemarks}
        />
      ) : null}
    </>
  );
}

export default function ReviewPage({ params }: PageProps<"/admin/applications/[id]">) {
  return (
    <Suspense fallback={<PageLoading title="Review application" />}>
      <ReviewContent params={params} />
    </Suspense>
  );
}
