// Placeholder shown while a page's data loads, so navigation feels instant.
export function PageLoading({ title }: { title: string }) {
  return (
    <div aria-busy="true" className="flex flex-col gap-6">
      <h1 className="text-[32px] font-medium leading-tight">{title}</h1>
      <div className="h-40 animate-pulse rounded-[var(--radius-ui)] border border-line bg-surface" />
    </div>
  );
}
