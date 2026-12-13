import Link from "next/link";
import { Logo } from "@/components/logo";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[62ch] flex-col items-start justify-center gap-6 px-6 py-16">
      <Logo />
      <div className="flex flex-col gap-2">
        <h1 className="text-[34px] font-medium leading-tight">This page is not available</h1>
        <p className="text-[15px] leading-relaxed text-ink-soft">
          The link may be wrong, or the record belongs to another account.
        </p>
      </div>
      <Link href="/dashboard" className={buttonClass("primary", "no-underline")}>Go to my dashboard</Link>
    </main>
  );
}
