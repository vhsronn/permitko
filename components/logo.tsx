// The PermitKo logo, drawn as vectors so it stays sharp and follows the
// light and dark color tokens. Matches the Logo components in Figma.

export function LogoMark({ size = 30, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <path d="M15 5 H41 L51 15 V59 H15 Z" fill="var(--logo-doc)" />
      <path d="M41 5 V15 H51 Z" fill="var(--logo-fold)" />
      <rect x="21" y="23" width="20" height="3.6" rx="1.8" fill="var(--logo-lines)" />
      <rect x="21" y="30.5" width="23" height="3.6" rx="1.8" fill="var(--logo-lines)" />
      <rect x="21" y="38" width="15" height="3.6" rx="1.8" fill="var(--logo-lines)" />
      <path d="M4 58.5 C 22 56.5 44 47 60.5 29.5 C 47.5 49.5 25 60.5 4 58.5 Z" fill="var(--logo-swoosh)" />
    </svg>
  );
}

export function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  const mark = size === "lg" ? 40 : 30;
  const text = size === "lg" ? "text-[30px]" : "text-[23px]";
  return (
    <span className="inline-flex items-center gap-2" aria-label="PermitKo">
      <LogoMark size={mark} />
      <span className={`font-display font-bold leading-none tracking-[-0.015em] ${text}`} aria-hidden="true">
        <span className="text-ink">Permit</span>
        <span className="text-[var(--logo-ko)]">Ko</span>
      </span>
    </span>
  );
}

export function LogoStacked() {
  return (
    <span className="inline-flex flex-col items-center gap-2.5" aria-label="PermitKo, business permit, apply and renew">
      <LogoMark size={76} />
      <span className="font-display text-[46px] font-bold leading-none tracking-[-0.015em]" aria-hidden="true">
        <span className="text-ink">Permit</span>
        <span className="text-[var(--logo-ko)]">Ko</span>
      </span>
      <span className="text-[9.5px] font-semibold uppercase tracking-[0.24em] text-ink-soft" aria-hidden="true">
        Business permit · Apply &amp; renew
      </span>
    </span>
  );
}
