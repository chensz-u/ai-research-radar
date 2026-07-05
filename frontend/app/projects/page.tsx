"use client";

import { useEffect, useState } from "react";
import { apiGet } from "@/lib/api";
import { ItemSummary } from "@/lib/types";
import ItemCard from "@/components/items/ItemCard";
import ItemFilters from "@/components/items/ItemFilters";
import { Sparkles, Github } from "lucide-react";

export default function ProjectsList() {
  const [items, setItems] = useState<ItemSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter States
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTag, setActiveTag] = useState("");
  const [sortBy, setSortBy] = useState("published_at");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const pageSize = 12;

  // Available tags in current mock/fetched set for Projects
  const availableTags = ["Agent", "RAG", "VLM", "LLM", "Framework", "Reasoning", "Benchmark"];

  useEffect(() => {
    async function fetchProjects() {
      try {
        setLoading(true);
        setError(null);
        const data = await apiGet<{ items: ItemSummary[]; total: number }>("/api/items", {
          type: "project",
          q: searchQuery || undefined,
          tag: activeTag || undefined,
          sort: sortBy,
          order: sortOrder,
          page: page,
          page_size: pageSize
        });
        setItems(data.items);
        setTotal(data.total);
      } catch (err: any) {
        console.error("Failed to load projects:", err);
        setError("Error loading projects from server. Displaying offline records.");
      } finally {
        setLoading(false);
      }
    }
    fetchProjects();
  }, [searchQuery, activeTag, sortBy, sortOrder, page]);

  // Reset page on filter changes
  useEffect(() => {
    setPage(1);
  }, [searchQuery, activeTag, sortBy, sortOrder]);

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="space-y-6">
      {/* Top Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <p className="text-xs text-indigo-400 font-semibold tracking-wider uppercase">Open Source Codebases</p>
          <h1 className="text-2xl font-black text-white tracking-tight mt-1 flex items-center gap-2">
            <Github className="h-6 w-6 text-indigo-500" /> GitHub Projects
          </h1>
          <p className="text-xs text-slate-400 mt-1.5">
            Monitored GitHub repositories, tracking star deltas, frameworks, agent architectures, and library updates.
          </p>
        </div>
        <span className="rounded-full bg-slate-800 border border-slate-700/50 px-3 py-1 text-xs font-semibold text-slate-300 self-start sm:self-center">
          {total} repositories tracked
        </span>
      </div>

      {/* Filter and Search Bar */}
      <ItemFilters
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        activeTag={activeTag}
        setActiveTag={setActiveTag}
        sortBy={sortBy}
        setSortBy={setSortBy}
        sortOrder={sortOrder}
        setSortOrder={setSortOrder}
        availableTags={availableTags}
      />

      {/* Offline Alert */}
      {error && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-xs text-amber-400 flex items-center gap-2">
          <Sparkles className="h-4 w-4 animate-spin" />
          <span>{error}</span>
        </div>
      )}

      {/* Content Layout */}
      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 animate-pulse">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-64 rounded-2xl border border-slate-850 bg-slate-900/30" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-20 rounded-2xl border border-dashed border-slate-800 bg-slate-900/10">
          <p className="text-slate-500 text-sm font-semibold">No repositories found matching the filters.</p>
          <button
            onClick={() => {
              setSearchQuery("");
              setActiveTag("");
            }}
            className="mt-3 text-xs text-indigo-400 hover:text-indigo-300 font-bold underline"
          >
            Clear Search & Tags
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <ItemCard 
                key={item.id} 
                item={item} 
                onTagClick={(tag) => setActiveTag(tag)}
              />
            ))}
          </div>

          {/* Pagination controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-800/80 pt-6">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-2 text-xs font-semibold text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-50 disabled:hover:bg-transparent"
              >
                Previous
              </button>
              <span className="text-xs text-slate-400 font-medium">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-2 text-xs font-semibold text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-50 disabled:hover:bg-transparent"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
