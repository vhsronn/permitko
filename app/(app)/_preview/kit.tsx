import type { ReactNode } from "react";
import { buttonClass } from "@/components/ui/button";

// Building blocks for preview screens: pages that show sample data so the
// design can be presented before the feature is built. Nothing here reads or
// writes the database, and every control is disabled.

export const peso = (n: number) =>
  `₱${n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export function PreviewBanner({ plannedFor }: { plannedFor: string }) {
  return (
    <div role="note" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[var(--radius-ui)] border border-dashed border-line-control bg-faint px-4 py-3 text-[13px]">
      <span className="rounded-[3px] bg-ink px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-surface">Preview</span>
      <span className="text-ink-soft">
        Sample data only. This page is not working yet. Planned for {plannedFor}.
      </span>
    </div>
  );
}

export function Panel({ title, aside, children, className = "" }: { title?: string; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`flex flex-col gap-4 rounded-[var(--radius-ui)] border border-line bg-surface p-5 ${className}`}>
      {title ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[19px] font-semibold">{title}</h2>
          {aside}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function DataTable({ head, rows, align }: { head: string[]; rows: ReactNode[][]; align?: ("left" | "right")[] }) {
  const cls = (i: number) => (align?.[i] === "right" ? "text-right" : "");
  return (
    <div className="overflow-x-auto rounded-[var(--radius-ui)] border border-line bg-surface">
      <table className="w-full text-left text-[14px]">
        <thead className="border-b border-line-strong text-[12px] text-ink-soft">
          <tr>{head.map((h, i) => <th key={h} className={`px-4 py-2.5 font-medium ${cls(i)}`}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, k) => (
            <tr key={k} className="border-t border-line first:border-t-0">
              {r.map((c, i) => <td key={i} className={`px-4 py-3 align-top ${cls(i)} ${typeof c === "string" && c.length <= 20 ? "whitespace-nowrap" : ""}`}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Stats({ items }: { items: [string, string][] }) {
  return (
    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {items.map(([label, value]) => (
        <div key={label} className="flex flex-col gap-1 rounded-[var(--radius-ui)] border border-line bg-surface p-4">
          <p className="text-[13px] text-ink-soft">{label}</p>
          <p className="tabular font-display text-[30px] font-medium leading-none">{value}</p>
        </div>
      ))}
    </div>
  );
}

const tones = {
  ok: "bg-ok-bg text-ok", warn: "bg-warn-bg text-warn", bad: "bg-bad-bg text-bad",
  info: "bg-info-bg text-info", neutral: "bg-faint text-ink-soft",
};

export function Tag({ tone = "neutral", children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-[3px] px-2.5 py-1 text-[12px] font-semibold ${tones[tone]}`}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

// Two lines in one table cell: a bold name and a small note under it.
export function Two({ main, sub }: { main: ReactNode; sub: ReactNode }) {
  return (
    <>
      <span className="font-semibold">{main}</span>
      <br />
      <span className="text-[12px] text-ink-soft">{sub}</span>
    </>
  );
}

export function FakeButton({ kind = "primary", children }: { kind?: "primary" | "secondary" | "danger"; children: ReactNode }) {
  return <button type="button" disabled title="Not working yet" className={buttonClass(kind)}>{children}</button>;
}

// A read-only form: every input, select and button inside is disabled.
export function FakeForm({ children }: { children: ReactNode }) {
  return <fieldset disabled className="flex min-w-0 flex-col gap-4">{children}</fieldset>;
}

const control = "rounded-[var(--radius-ui)] border border-line-field bg-surface px-3 py-2.5 text-[14px] text-ink disabled:opacity-80";

export function FakeInput({ label, value, type = "text" }: { label: string; value?: string; type?: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-ink">{label}</span>
      <input type={type} defaultValue={value} className={control} />
    </label>
  );
}

export function FakeSelect({ label, value, options }: { label: string; value: string; options: string[] }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-ink">{label}</span>
      <select defaultValue={value} className={control}>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </label>
  );
}

export function FakeTextarea({ label, value }: { label: string; value?: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-ink">{label}</span>
      <textarea rows={3} defaultValue={value} className={control} />
    </label>
  );
}

export function FakeCheck({ label, checked, note }: { label: string; checked?: boolean; note?: string }) {
  return (
    <label className="flex items-start gap-2.5 text-[14px]">
      <input type="checkbox" defaultChecked={checked} className="mt-0.5 size-4 accent-[var(--accent)]" />
      <span>
        {label}
        {note ? <span className="block text-[12px] text-ink-soft">{note}</span> : null}
      </span>
    </label>
  );
}

export function FakeRadio({ name, label, checked, note }: { name: string; label: string; checked?: boolean; note?: string }) {
  return (
    <label className="flex items-start gap-2.5 text-[14px]">
      <input type="radio" name={name} defaultChecked={checked} className="mt-0.5 size-4 accent-[var(--accent)]" />
      <span>
        {label}
        {note ? <span className="block text-[12px] text-ink-soft">{note}</span> : null}
      </span>
    </label>
  );
}

export function KeyValues({ items }: { items: [string, ReactNode][] }) {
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
