import type { SelectHTMLAttributes } from "react";

type Props = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string; name: string; options: readonly string[]; error?: string; placeholder?: string;
};

export function Select({ label, name, options, error, placeholder = "Choose one", ...select }: Props) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-[13px] font-medium text-ink">{label}</label>
      <select
        id={name}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${name}-error` : undefined}
        className={`rounded-[var(--radius-ui)] border bg-surface px-3 py-2.5 text-[14px] text-ink outline-none transition-colors duration-150 focus-visible:border-accent ${error ? "border-bad" : "border-line-field"}`}
        {...select}
      >
        <option value="">{placeholder}</option>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
      {error ? <p id={`${name}-error`} className="text-[12px] text-bad">{error}</p> : null}
    </div>
  );
}
