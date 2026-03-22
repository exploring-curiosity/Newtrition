"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import type { ResearchInsight } from "@/data/sample-insights";
import { InsightCard } from "@/components/insight-card";
import { InsightSkeleton } from "@/components/insight-skeleton";

interface LiveFeedProps {
  themeId: string;
  searchTerm: string;
  onLoadingChange?: (loading: boolean) => void;
}

export function LiveFeed({ themeId, searchTerm, onLoadingChange }: LiveFeedProps) {
  const [insights, setInsights] = useState<ResearchInsight[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const stableOnLoadingChange = useCallback(
    (v: boolean) => onLoadingChange?.(v),
    [onLoadingChange],
  );

  useEffect(() => {
    let aborted = false;
    async function load() {
      setLoading(true);
      stableOnLoadingChange(true);
      setError(null);
      try {
        const q = searchTerm ? `&q=${encodeURIComponent(searchTerm)}` : "";
        const res = await fetch(`/api/research?theme=${themeId}${q}`);
        if (!res.ok) throw new Error("fetch failed");
        const data = await res.json();
        if (!aborted) setInsights(data.insights ?? []);
      } catch {
        if (!aborted) setError("Could not reach the research server. Please try again.");
      } finally {
        if (!aborted) {
          setLoading(false);
          stableOnLoadingChange(false);
        }
      }
    }
    load();
    return () => { aborted = true; };
  }, [themeId, searchTerm, stableOnLoadingChange]);

  const content = useMemo(() => {
    if (loading) {
      return (
        <div className="grid gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <InsightSkeleton key={i} />
          ))}
        </div>
      );
    }

    if (error) {
      return (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-[13px] text-red-700">
          {error}
        </div>
      );
    }

    if (!insights.length) {
      return (
        <div className="rounded-lg border border-border bg-card px-4 py-10 text-center">
          <p className="font-display text-lg text-secondary">
            {searchTerm
              ? `No results for "${searchTerm}"`
              : "No papers found"}
          </p>
          <p className="mt-1 text-[13px] text-tertiary">
            {searchTerm ? "Try a different search term." : "Try another category."}
          </p>
        </div>
      );
    }

    return (
      <div className="grid gap-5">
        {insights.map((insight) => (
          <InsightCard key={insight.id} insight={insight} />
        ))}
      </div>
    );
  }, [loading, error, insights, searchTerm]);

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-medium uppercase tracking-wider text-tertiary">
          Latest findings
        </span>
        {!loading && insights.length > 0 && (
          <span className="text-[12px] text-tertiary">
            {insights.length} paper{insights.length !== 1 ? "s" : ""}
          </span>
        )}
      </div>
      {content}
    </section>
  );
}
