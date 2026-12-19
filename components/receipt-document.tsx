import { AssessmentTable } from "@/components/assessment-table";
import { LogoMark } from "@/components/logo";
import { peso } from "@/lib/assessment";
import { formatDate, formatDateTime } from "@/lib/format";
import type { ReceiptDoc } from "@/lib/documents";

// PK-26: the printable payment receipt. Always light, like paper.
export function ReceiptDocument({ receipt }: { receipt: ReceiptDoc }) {
  const facts: [string, string][] = [
    ["Received from", receipt.ownerName], ["Business", receipt.businessName],
    ["Application no.", receipt.applicationNo], ["Official receipt (OR) no.", receipt.orNumber],
    ["Paid on", `${formatDate(receipt.paymentDate)}, ${receipt.channel}`], ["Recorded by", receipt.recordedBy ?? "BPLO admin"],
  ];
  return (
    <article data-theme="light" className="mx-auto flex w-full max-w-[760px] flex-col gap-6 rounded-[var(--radius-ui)] border border-line-strong bg-surface p-8 text-ink print:max-w-none print:border-0 print:p-0">
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
        <div className="flex items-center gap-3">
          <LogoMark size={40} />
          <div>
            <p className="text-[13px] font-semibold">City of Cabuyao, Laguna</p>
            <p className="text-[12px] text-ink-soft">Business Permits and Licensing Office</p>
          </div>
        </div>
        <div className="text-right">
          <h1 className="font-display text-[26px] font-medium leading-tight">Payment receipt</h1>
          <p className="tabular text-[14px] font-semibold">{receipt.receiptNo}</p>
          <p className="text-[12px] text-ink-soft">Issued {formatDateTime(receipt.issuedAt)}</p>
        </div>
      </header>
      <dl className="grid gap-x-8 gap-y-3 text-[14px] sm:grid-cols-2">
        {facts.map(([k, v]) => (
          <div key={k} className="flex flex-col gap-0.5"><dt className="text-[12px] text-ink-soft">{k}</dt><dd className="font-medium">{v}</dd></div>
        ))}
      </dl>
      {receipt.assessment ? <AssessmentTable assessment={receipt.assessment} totalLabel="Total paid" /> : (
        <p className="text-right font-display text-[22px] font-semibold">Total paid {peso(receipt.amount)}</p>
      )}
      <p className="text-[12px] text-ink-soft">
        This receipt confirms that the BPLO recorded the payment above, made at the City Treasurer&apos;s Office under the official receipt number shown.
      </p>
    </article>
  );
}
