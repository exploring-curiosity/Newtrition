import type { ResearchInsight } from "@/data/sample-insights";
import { WELLNESS_THEMES } from "@/data/themes";
import { ArrowUpRight, ChevronDown } from "lucide-react";

export function InsightCard({ insight }: { insight: ResearchInsight }) {
  const theme = WELLNESS_THEMES.find((t) => t.id === insight.themeId);
  const accentColor = theme?.color ?? "#C2410C";

  return (
    <article
      className="group relative overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-[0_2px_20px_-4px_rgba(0,0,0,0.08)]"
      style={{ borderLeftWidth: "3px", borderLeftColor: accentColor }}
    >
      <div className="px-5 py-5">
        {/* Category + journal */}
        <div className="mb-4 flex items-center gap-2 text-[11px] uppercase tracking-wider text-tertiary">
          {theme && <span>{theme.emoji}</span>}
          <span className="font-medium" style={{ color: accentColor }}>
            {theme?.label}
          </span>
          <span className="text-border">|</span>
          <span>{insight.journal}</span>
        </div>

        {/* Hook — Instrument Serif, large, the scroll-stopper */}
        <h3 className="font-display text-[24px] leading-[1.2] text-primary mb-2 tracking-[-0.01em]">
          {insight.hook}
        </h3>

        {/* Headline — one sentence key finding */}
        <p className="text-[15px] leading-[1.6] text-secondary mb-4">
          {insight.headline}
        </p>

        {/* Bottom line — warm accent background */}
        <div className="rounded-lg border border-accent/10 bg-accent-light px-4 py-3 mb-4">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-accent mb-1">
            Takeaway
          </p>
          <p className="text-[14px] leading-[1.5] text-primary/85">
            {insight.bottomLine}
          </p>
        </div>

        {/* Expandable: why it matters */}
        <details className="group/details">
          <summary className="flex cursor-pointer select-none items-center gap-1.5 text-[12px] font-medium text-tertiary transition-colors hover:text-secondary list-none [&::-webkit-details-marker]:hidden">
            <ChevronDown className="h-3.5 w-3.5 text-tertiary transition-transform group-open/details:rotate-180" />
            Read more
          </summary>
          <p className="mt-3 text-[14px] leading-[1.65] text-secondary/80 border-l-2 border-border-light pl-4">
            {insight.whyItMatters}
          </p>
        </details>
      </div>

      {/* Source footer */}
      <div className="flex items-center justify-between border-t border-border-light px-5 py-2.5">
        <span className="max-w-[75%] truncate text-[11px] text-tertiary">
          {insight.citation?.authors} · {insight.citation?.year}
        </span>
        <a
          href={insight.citation?.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-[11px] font-medium text-accent transition-colors hover:text-accent-muted"
        >
          PubMed <ArrowUpRight className="h-3 w-3" />
        </a>
      </div>
    </article>
  );
}
