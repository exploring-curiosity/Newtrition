export function InsightSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card" style={{ borderLeftWidth: "3px", borderLeftColor: "#E8E4DF" }}>
      <div className="space-y-4 px-5 py-5">
        <div className="flex items-center gap-2">
          <div className="h-3 w-20 animate-shimmer rounded bg-border-light" />
          <div className="h-3 w-px bg-border" />
          <div className="h-3 w-28 animate-shimmer rounded bg-border-light" />
        </div>
        <div className="space-y-2">
          <div className="h-6 w-[85%] animate-shimmer rounded bg-border-light" />
          <div className="h-6 w-[60%] animate-shimmer rounded bg-border-light" />
        </div>
        <div className="h-4 w-full animate-shimmer rounded bg-border-light/60" />
        <div className="h-4 w-4/5 animate-shimmer rounded bg-border-light/60" />
        <div className="rounded-lg bg-accent-light/50 p-4">
          <div className="h-3 w-16 animate-shimmer rounded bg-border-light" />
          <div className="mt-2 h-3 w-5/6 animate-shimmer rounded bg-border-light/70" />
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-border-light px-5 py-2.5">
        <div className="h-3 w-32 animate-shimmer rounded bg-border-light" />
        <div className="h-3 w-14 animate-shimmer rounded bg-border-light" />
      </div>
    </div>
  );
}
