import { peso, type Assessment } from "@/lib/assessment";

// PK-21 and PK-22: the fee breakdown and total, for the admin and the owner.
export function AssessmentTable({ assessment, totalLabel = "Total to pay" }: { assessment: Assessment; totalLabel?: string }) {
  return (
    <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
      <table className="w-full text-left text-[14px]">
        <thead className="border-b border-line-strong text-[12px] text-ink-soft">
          <tr><th className="px-4 py-2.5 font-medium">Fee</th><th className="px-4 py-2.5 font-medium">Basis</th><th className="px-4 py-2.5 text-right font-medium">Amount</th></tr>
        </thead>
        <tbody>
          {assessment.items.map((i) => (
            <tr key={i.fee} className="border-t border-line first:border-t-0">
              <td className="px-4 py-3">{i.fee}</td>
              <td className="px-4 py-3 text-ink-soft">{i.basis}</td>
              <td className="tabular whitespace-nowrap px-4 py-3 text-right">{peso(i.amount)}</td>
            </tr>
          ))}
          <tr className="border-t border-line-strong">
            <td className="px-4 py-3 font-semibold" colSpan={2}>{totalLabel}</td>
            <td className="tabular whitespace-nowrap px-4 py-3 text-right font-display text-[19px] font-semibold">{peso(assessment.total)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
