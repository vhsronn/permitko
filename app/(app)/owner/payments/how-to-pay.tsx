// PK-22: payment happens at City Hall, outside PermitKo.
export function HowToPay({ applicationNo }: { applicationNo: string }) {
  return (
    <ol className="flex list-decimal flex-col gap-1.5 pl-5 text-[14px]">
      <li>Go to the City Treasurer&apos;s Office at Cabuyao City Hall and give the application number <span className="tabular font-semibold">{applicationNo}</span>.</li>
      <li>Pay the total above in cash or by manager&apos;s check, and keep the official receipt.</li>
      <li>The BPLO records your payment. Your receipt and permit then appear in PermitKo, and you get a notification.</li>
    </ol>
  );
}
