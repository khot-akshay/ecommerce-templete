"use client";

import { X } from "lucide-react";
import { useState } from "react";

interface FilterValue {
  id: number;
  value: string;
}

interface FilterChipsProps {
  selectedFilters: Record<string, { id: number; values: FilterValue[] }>;
  onRemoveFilter: (attributeCode: string, valueId: number) => void;
  onClearAll: () => void;
}

export default function FilterChips({
  selectedFilters,
  onRemoveFilter,
  onClearAll,
}: FilterChipsProps) {
  const [showAll, setShowAll] = useState(false);

  const hasFilters = Object.keys(selectedFilters).length > 0;
  if (!hasFilters) return null;

  const allFilters = Object.entries(selectedFilters).flatMap(([attr, data]) =>
    data.values.map((val) => ({ attr, val }))
  );

  const visibleFilters = showAll ? allFilters : allFilters.slice(0, 5);

  return (
    <div
      className="
        grid grid-cols-1 md:grid-cols-12 items-center gap-3 mb-4
      "
    >
      {/* Filter Chips Section */}
      <div
        className="
          md:col-span-10 
          flex gap-2
          overflow-x-auto md:overflow-visible
          md:flex-wrap
          scrollbar-hide
          pb-2
        "
      >
        {visibleFilters.map(({ attr, val }) => (
          <div
            key={`${attr}-${val.id}`}
            className="flex items-center bg-white text-muted-foreground text-sm px-4 py-2 rounded-md border border-border flex-shrink-0"
          >
            <span className="whitespace-nowrap text-mono">{val.value}</span>
            <button
              className="ml-2 text-gray-400 hover:text-gray-600 cursor-pointer"
              onClick={() => onRemoveFilter(attr, val.id)}
            >
              <X size={14} />
            </button>
          </div>
        ))}

        {/* Show More Button */}
        {allFilters.length > 5 && (
          <button
            className="text-primary text-mono text-sm cursor-pointer font-medium hover:underline flex-shrink-0"
            onClick={() => setShowAll(!showAll)}
          >
            {showAll ? "Show Less" : "Show More"}
          </button>
        )}
      </div>

      {/* Reset Filters Button */}
      <div
        className="
          md:col-span-2 
          flex justify-end
          md:justify-end
          md:mt-0 mt-2
        "
      >
        <button
          onClick={onClearAll}
          className="
            bg-primary cursor-pointer text-white text-sans px-4 py-2 rounded-md text-sm font-medium 
            hover:bg-primary/90 transition w-full md:w-auto
          "
        >
          Reset Filters
        </button>
      </div>
    </div>
  );
}
