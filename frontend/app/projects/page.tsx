"use client";

import { useEffect, useState } from "react";
import { apiGet } from "@/lib/api";
import { ItemSummary } from "@/lib/types";
import ItemCard from "@/components/items/ItemCard";
import ItemFilters from "@/components/items/ItemFilters";
import { Sparkles } from "lucide-react";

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
      } catch (err) {
        console.error("Failed to load projects:", err);
        setItems([]);
        setTotal(0);
        setError("Could not load projects. Check the API connection.");
      } finally {
        setLoading(false);
      }
    }
    fetchProjects();
  }, [searchQuery, activeTag, sortBy, sortOrder, page]);

  // Reset page on filter changes
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPage(1);
  }, [searchQuery, activeTag, sortBy, sortOrder]);

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="space-y-10">
      {/* Top Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#EAE3DB] pb-7">
        <div>
          <p className="text-[10px] text-[#A75D34] font-bold tracking-widest uppercase">Open Source Codebases</p>
          <h1 className="text-3xl font-medium text-[#2C2924] tracking-tight mt-1">
            GitHub Projects
          </h1>
          <p className="text-sm text-[#7C7267] font-normal leading-relaxed mt-2 max-w-2xl">
            Monitored GitHub repositories, tracking star deltas, frameworks, agent architectures, and library updates.
          </p>
        </div>
        <span className="rounded-md bg-white border border-[#EAE3DB] px-3 py-1.5 text-xs font-semibold text-[#6C6359] self-start sm:self-center">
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

      {/* Request error */}
      {error && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-xs text-amber-700 flex items-center gap-2">
          <Sparkles className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Content Layout */}
      {loading ? (
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 animate-pulse">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-64 rounded-2xl border border-[#EAE3DB] bg-white" />
          ))}
        </div>
      ) : error ? null : items.length === 0 ? (
        <div className="text-center py-20 rounded-2xl border border-dashed border-[#EAE3DB] bg-white">
          <p className="text-[#8C8375] text-sm font-semibold">No repositories found matching the filters.</p>
          <button
            onClick={() => {
              setSearchQuery("");
              setActiveTag("");
            }}
            className="mt-3 text-xs text-[#A75D34] hover:text-[#8F4E29] font-bold underline"
          >
            Clear Search & Tags
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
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
            <div className="flex items-center justify-between border-t border-[#EAE3DB] pt-8">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="rounded-xl border border-[#EAE3DB] bg-white px-4 py-2 text-xs font-semibold text-[#6C6359] hover:bg-[#FAF7F2] hover:text-[#2D2A26] disabled:opacity-50 disabled:hover:bg-transparent"
              >
                Previous
              </button>
              <span className="text-xs text-[#8C8375] font-medium">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="rounded-xl border border-[#EAE3DB] bg-white px-4 py-2 text-xs font-semibold text-[#6C6359] hover:bg-[#FAF7F2] hover:text-[#2D2A26] disabled:opacity-50 disabled:hover:bg-transparent"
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
