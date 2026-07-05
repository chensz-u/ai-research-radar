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
          <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by title, abstract keywords, summary..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full rounded-xl border border-slate-800 bg-slate-900/40 py-2.5 pr-4 pl-10 text-sm text-slate-100 placeholder-slate-500 outline-none transition-all focus:border-indigo-500/80 focus:bg-slate-900/70 focus:ring-2 focus:ring-indigo-500/10"
          />
        </div>

        {/* Sort and Order Dropdowns */}
        <div className="flex items-center gap-2">
          {/* Sort By Select */}
          <div className="relative flex items-center rounded-xl border border-slate-800 bg-slate-900/40 px-3 py-2 text-sm text-slate-300">
            <SlidersHorizontal className="mr-2 h-4 w-4 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-transparent text-slate-300 outline-none cursor-pointer pr-4 font-medium"
            >
              <option value="published_at" className="bg-slate-950 text-slate-300">Published Date</option>
              <option value="impact_score" className="bg-slate-950 text-slate-300">Impact Score</option>
              <option value="maturity_score" className="bg-slate-950 text-slate-300">Maturity Score</option>
              <option value="title" className="bg-slate-950 text-slate-300">Title Alphabetical</option>
            </select>
          </div>

          {/* Toggle Order Button */}
          <button
            onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}
            className="rounded-xl border border-slate-800 bg-slate-900/40 p-2.5 text-slate-300 hover:bg-slate-800/80 hover:text-white transition-colors"
            title={sortOrder === "asc" ? "Sort Ascending" : "Sort Descending"}
          >
            <ArrowUpDown className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Filter by Tag horizontal list */}
      {availableTags.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-thin">
          <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider shrink-0 mr-1">
            Filter Tags:
          </span>
          <button
            onClick={() => setActiveTag("")}
            className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all shrink-0 ${
              activeTag === ""
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/10"
                : "bg-slate-900/40 text-slate-400 border border-slate-800/60 hover:bg-slate-800/60 hover:text-slate-200"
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
                  ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/10"
                  : "bg-slate-900/40 text-slate-400 border border-slate-800/60 hover:bg-slate-800/60 hover:text-slate-200"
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
