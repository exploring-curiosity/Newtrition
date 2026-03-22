"use client";

import type { WellnessTheme } from "@/data/themes";
import { cn } from "@/lib/utils";

interface ThemeSelectorProps {
  themes: WellnessTheme[];
  activeThemeId: string;
  onSelect: (id: string) => void;
}

export function ThemeSelector({ themes, activeThemeId, onSelect }: ThemeSelectorProps) {
  return (
    <nav className="no-scrollbar -mx-5 flex gap-0 overflow-x-auto border-b border-border-light px-5">
      {themes.map((theme) => {
        const isActive = theme.id === activeThemeId;
        return (
          <button
            key={theme.id}
            onClick={() => onSelect(theme.id)}
            className={cn(
              "relative shrink-0 px-3 pb-3 pt-1 text-[13px] font-medium transition-colors whitespace-nowrap",
              isActive
                ? "text-primary"
                : "text-tertiary hover:text-secondary",
            )}
          >
            <span className="mr-1">{theme.emoji}</span>
            {theme.label}
            {isActive && (
              <span className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-accent" />
            )}
          </button>
        );
      })}
    </nav>
  );
}
