import { LogoMark } from "@/components/logo";
import { formatDate } from "@/lib/format";
import type { PermitDoc } from "@/lib/documents";

// PK-26: the printable Mayor's Permit. Always light, like paper, even in dark mode.
export function PermitDocument({ permit }: { permit: PermitDoc }) {
  const b = permit.business;
  return (
    <article data-theme="light" className="relative mx-auto flex w-full max-w-[760px] flex-col gap-6 border-[3px] border-double border-accent bg-surface p-10 text-center text-ink print:max-w-none print:border-accent">
      {!permit.active ? (
        <p className="absolute right-6 top-6 rotate-6 rounded-[3px] border-2 border-bad px-3 py-1 text-[13px] font-bold uppercase tracking-widest text-bad">Expired</p>
      ) : null}
      <header className="flex flex-col items-center gap-2">
        <LogoMark size={52} />
        <p className="text-[12px] uppercase tracking-[0.18em] text-ink-soft">Republic of the Philippines · City of Cabuyao, Laguna</p>
        <p className="text-[13px] font-semibold text-ink-soft">Business Permits and Licensing Office</p>
      </header>
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-[38px] font-medium leading-tight">Mayor&apos;s Permit</h1>
        <p className="tabular text-[14px] text-ink-soft">Permit no. <span className="font-semibold text-ink">{permit.permitNo}</span></p>
      </div>
      <p className="text-[14px] text-ink-soft">This permit is granted to</p>
      <div className="flex flex-col gap-1">
        <p className="font-display text-[28px] font-semibold leading-tight">{b.name}</p>
        {b.tradeName ? <p className="text-[14px]">Trading as {b.tradeName}</p> : null}
        <p className="text-[14px]">Owned by {permit.ownerName} · {b.type}{b.line ? `, ${b.line}` : ""}</p>
        <p className="text-[14px] text-ink-soft">{b.address}, Brgy. {b.barangay}, City of Cabuyao, Laguna</p>
      </div>
      <p className="mx-auto max-w-[56ch] text-[13px] leading-relaxed text-ink-soft">
        to operate the business named above at the address above, subject to the laws and ordinances of the City of Cabuyao.
        This permit must be displayed in a visible place at the business.
      </p>
      <div className="grid grid-cols-3 gap-4 border-y border-line py-5 text-[14px]">
        <div><p className="text-[12px] text-ink-soft">Issued on</p><p className="font-semibold">{formatDate(permit.issueDate)}</p></div>
        <div><p className="text-[12px] text-ink-soft">Valid until</p><p className="font-semibold">{formatDate(permit.expiryDate)}</p></div>
        <div><p className="text-[12px] text-ink-soft">{permit.applicationType === "renewal" ? "Renewal" : "Application"}</p><p className="tabular font-semibold">{permit.applicationNo ?? "None"}</p></div>
      </div>
      <div className="grid grid-cols-2 gap-10 pt-6 text-[13px]">
        <div className="flex flex-col items-center gap-1"><span className="w-full border-t border-ink" /><span>Head, Business Permits and Licensing Office</span></div>
        <div className="flex flex-col items-center gap-1"><span className="w-full border-t border-ink" /><span>City Mayor</span></div>
      </div>
      <footer className="text-[12px] text-ink-soft">
        Reference no. <span className="tabular font-semibold text-ink">{permit.referenceNo}</span>. Give this number to the BPLO to check that this permit is genuine.
      </footer>
    </article>
  );
}
