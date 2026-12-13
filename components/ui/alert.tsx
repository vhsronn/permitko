import type { ReactNode } from "react";

const tones = {
  bad: "bg-bad-bg text-bad",
  ok: "bg-ok-bg text-ok",
  warn: "bg-warn-bg text-warn",
  info: "bg-info-bg text-info",
};

export function Alert({ tone, title, children }: { tone: keyof typeof tones; title?: string; children?: ReactNode }) {
  return (
    <div role={tone === "bad" ? "alert" : "status"} className={`rounded-[var(--radius-ui)] px-4 py-3 text-[13px] ${tones[tone]}`}>
      {title ? <p className="font-semibold">{title}</p> : null}
      {children ? <div className={title ? "mt-0.5 text-ink" : ""}>{children}</div> : null}
    </div>
  );
}
