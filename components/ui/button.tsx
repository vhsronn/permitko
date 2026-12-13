import type { ButtonHTMLAttributes } from "react";

const styles = {
  primary: "bg-accent text-on-accent hover:opacity-90",
  secondary: "border border-line-control bg-surface text-ink hover:border-ink-soft",
  danger: "border border-bad bg-surface text-bad hover:bg-bad-bg",
};

export function buttonClass(kind: keyof typeof styles = "primary", extra = "") {
  return `inline-flex items-center justify-center gap-2 rounded-[var(--radius-ui)] px-4 py-2.5 text-[14px] font-semibold transition-[opacity,background-color,border-color] duration-150 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 ${styles[kind]} ${extra}`;
}

export function Button({ kind = "primary", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: keyof typeof styles }) {
  return <button className={buttonClass(kind, className)} {...props} />;
}
