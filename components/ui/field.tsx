import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string; name: string; error?: string; hint?: string };

export function Field({ label, name, error, hint, ...input }: Props) {
  const describedBy = error ? `${name}-error` : hint ? `${name}-hint` : undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-[13px] font-medium text-ink">
        {label}
      </label>
      <input
        id={name}
        name={name}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`rounded-[var(--radius-ui)] border bg-surface px-3 py-2.5 text-[14px] text-ink outline-none transition-colors duration-150 placeholder:text-muted focus-visible:border-accent ${error ? "border-bad" : "border-line-field"}`}
        {...input}
      />
      {error ? (
        <p id={`${name}-error`} className="text-[12px] text-bad">{error}</p>
      ) : hint ? (
        <p id={`${name}-hint`} className="text-[12px] text-ink-soft">{hint}</p>
      ) : null}
    </div>
  );
}
