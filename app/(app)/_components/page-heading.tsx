import type { ReactNode } from "react";

export function PageHeading({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-[32px] font-medium leading-tight">{title}</h1>
        {subtitle ? <p className="text-[14px] text-ink-soft">{subtitle}</p> : null}
      </div>
      {children}
    </div>
  );
}
