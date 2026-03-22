"use client";

import { useState } from "react";
import { Search } from "lucide-react";

interface SearchBarProps {
  onSearch: (value: string) => void;
  isLoading: boolean;
}

export function SearchBar({ onSearch, isLoading }: SearchBarProps) {
  const [value, setValue] = useState("");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(value.trim());
      }}
      className="flex items-center gap-2.5 rounded-lg border border-border bg-card px-3.5 py-2.5"
    >
      <Search className="h-4 w-4 shrink-0 text-tertiary" />
      <input
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search topics, e.g. creatine, magnesium sleep..."
        className="min-w-0 flex-1 bg-transparent text-[14px] text-primary placeholder:text-tertiary focus:outline-none"
      />
      <button
        type="submit"
        disabled={isLoading}
        className="shrink-0 rounded-md bg-primary px-3.5 py-1 text-[12px] font-semibold text-card transition-opacity hover:opacity-80 disabled:opacity-30"
      >
        {isLoading ? "..." : "Search"}
      </button>
    </form>
  );
}
