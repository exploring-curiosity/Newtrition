"use client";

import { useState, useCallback } from "react";
import { ThemeSelector } from "@/components/theme-selector";
import { LiveFeed } from "@/components/live-feed";
import { SearchBar } from "@/components/search-bar";
import type { WellnessTheme } from "@/data/themes";

export function ClientExperience({ themes }: { themes: WellnessTheme[] }) {
  const [activeTheme, setActiveTheme] = useState(themes[0]?.id ?? "");
  const [searchTerm, setSearchTerm] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  const handleLoadingChange = useCallback((v: boolean) => setIsSearching(v), []);

  return (
    <section className="space-y-7">
      <ThemeSelector themes={themes} activeThemeId={activeTheme} onSelect={setActiveTheme} />
      <SearchBar onSearch={setSearchTerm} isLoading={isSearching} />
      <LiveFeed themeId={activeTheme} searchTerm={searchTerm} onLoadingChange={handleLoadingChange} />
    </section>
  );
}
