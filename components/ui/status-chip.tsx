import { statusLabel, statusTone } from "@/lib/format";

const tones = {
  ok: "bg-ok-bg text-ok", warn: "bg-warn-bg text-warn", bad: "bg-bad-bg text-bad",
  info: "bg-info-bg text-info", neutral: "bg-faint text-ink-soft",
};

export function StatusChip({ status }: { status: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 text-[12px] font-semibold ${tones[statusTone(status)]}`}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {statusLabel(status)}
    </span>
  );
}
