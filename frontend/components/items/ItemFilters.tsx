"use client";

import { Search, SlidersHorizontal, ArrowUpDown } from "lucide-react";

interface ItemFiltersProps {
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  activeTag: string;
  setActiveTag: (tag: string) => void;
  sortBy: string;
  setSortBy: (sort: string) => void;
  sortOrder: "asc" | "desc";
  setSortOrder: (order: "asc" | "desc") => void;
  availableTags: string[];
}

export default function ItemFilters({
  searchQuery,
  setSearchQuery,
  activeTag,
  setActiveTag,
  sortBy,
  setSortBy,
  sortOrder,
  setSortOrder,
  availableTags
}: ItemFiltersProps) {
  return (
    <div className="space-y-4">
      {/* Search and Sort controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8C8375]" />
          <input
            type="text"
            placeholder="Search by title, abstract keywords, summary..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-[#EAE3DB] bg-white py-2 pr-4 pl-10 text-sm text-[#2D2A26] placeholder-[#8C8375] outline-none transition-all focus:border-[#A75D34] focus:ring-2 focus:ring-[#A75D34]/5"
          />
        </div>

        {/* Sort and Order Dropdowns */}
        <div className="flex items-center gap-2">
          {/* Sort By Select */}
          <div className="relative flex items-center rounded-xl border border-[#EAE3DB] bg-white px-3 py-2 text-sm text-[#6C6359]">
            <SlidersHorizontal className="mr-2 h-4 w-4 text-[#8C8375]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-transparent text-[#6C6359] outline-none cursor-pointer pr-4 font-medium"
            >
              <option value="published_at" className="bg-white text-[#2D2A26]">Published Date</option>
              <option value="impact_score" className="bg-white text-[#2D2A26]">Impact Score</option>
              <option value="maturity_score" className="bg-white text-[#2D2A26]">Maturity Score</option>
              <option value="title" className="bg-white text-[#2D2A26]">Title Alphabetical</option>
            </select>
          </div>

          {/* Toggle Order Button */}
          <button
            onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
            className="rounded-xl border border-[#EAE3DB] bg-white p-2.5 text-[#6C6359] hover:bg-[#FAF7F2] hover:text-[#2D2A26] transition-colors"
            title={sortOrder === "asc" ? "Sort Ascending" : "Sort Descending"}
          >
            <ArrowUpDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Filter by Tag horizontal list */}
      {availableTags.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-thin">
          <span className="text-xs text-[#8C8375] font-semibold uppercase tracking-wider shrink-0 mr-1">
            Filter Tags:
          </span>
          <button
            onClick={() => setActiveTag("")}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all shrink-0 ${
              activeTag === ""
                ? "bg-[#A75D34] text-white"
                : "bg-white text-[#6C6359] border border-[#EAE3DB] hover:bg-[#FAF7F2] hover:text-[#2D2A26]"
            }`}
          >
            All Themes
          </button>
          {availableTags.map((tag) => (
            <button
              key={tag}
              onClick={() => setActiveTag(tag)}
              className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all shrink-0 ${
                activeTag.toLowerCase() === tag.toLowerCase()
                  ? "bg-[#A75D34] text-white"
                  : "bg-white text-[#6C6359] border border-[#EAE3DB] hover:bg-[#FAF7F2] hover:text-[#2D2A26]"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
