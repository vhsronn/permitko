import Link from "next/link";
import { notFound } from "next/navigation";
import { PermitDocument } from "@/components/permit-document";
import { PrintButton } from "@/components/print-button";
import { ReceiptDocument } from "@/components/receipt-document";
import { getPermit, getReceipt } from "@/lib/documents";
import { createClient } from "@/lib/supabase/server";

// PK-26: a permit or receipt with a Print button. Only the document prints.
export async function DocumentView({ kind, params, back }: { kind: "permit" | "receipt"; params: Promise<{ id: string }>; back: { href: string; label: string } }) {
  const { id } = await params;
  const supabase = await createClient();
  let document: React.ReactNode;
  if (kind === "permit") {
    const permit = await getPermit(supabase, id);
    if (!permit) notFound();
    document = <PermitDocument permit={permit} />;
  } else {
    const receipt = await getReceipt(supabase, id);
    if (!receipt) notFound();
    document = <ReceiptDocument receipt={receipt} />;
  }
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={back.href} className="text-[13px] font-semibold text-accent">← {back.label}</Link>
        <PrintButton label={kind === "permit" ? "Print permit" : "Print receipt"} />
      </div>
      {document}
    </>
  );
}
