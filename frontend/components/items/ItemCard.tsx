"use client";

import Link from "next/link";
import { ItemSummary } from "@/lib/types";
import ScoreBadge from "./ScoreBadge";
import TagList from "./TagList";
import { ExternalLink, Calendar, ArrowRight } from "lucide-react";

interface ItemCardProps {
  item: ItemSummary;
  onTagClick?: (tag: string) => void;
}

export default function ItemCard({ item, onTagClick }: ItemCardProps) {
  const publishedDate = item.published_at 
    ? new Date(item.published_at).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null;

  // Resolve source badge style
  const getSourceStyle = (sourceName: string) => {
    const name = sourceName.toLowerCase();
    if (name.includes("arxiv")) return "bg-red-500/10 border-red-500/30 text-red-400";
    if (name.includes("github")) return "bg-slate-300/10 border-slate-300/30 text-slate-300";
    if (name.includes("hugging")) return "bg-amber-500/10 border-amber-500/30 text-amber-400";
    return "bg-indigo-500/10 border-indigo-500/30 text-indigo-400";
  };

  return (
    <article className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/30 p-6 shadow-xl backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-slate-700/80 hover:bg-slate-900/50">
      <div>
        {/* Card Header metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            {/* Source badge */}
            <span className={`rounded-md border px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider ${getSourceStyle(item.source.name)}`}>
              {item.source.name}
            </span>
            {/* Published date */}
            {publishedDate && (
              <span className="flex items-center gap-1 text-[10px] text-slate-500 font-semibold">
                <Calendar className="h-3 w-3" />
                {publishedDate}
              </span>
            )}
          </div>

          {/* Scores */}
          <div className="flex items-center gap-1.5">
            {item.insight && (
              <>
                <ScoreBadge score={item.insight.impact_score} label="Impact" />
                <ScoreBadge score={item.insight.maturity_score} label="Maturity" />
              </>
            )}
          </div>
        </div>

        {/* Title */}
        <Link href={`/items/${item.id}`} className="block mb-2 group">
          <h3 className="text-sm sm:text-base font-extrabold text-white leading-snug group-hover:text-indigo-400 transition-colors line-clamp-2">
            {item.title}
          </h3>
        </Link>

        {/* Summary */}
        <p className="text-xs text-slate-400 leading-relaxed mb-4 line-clamp-3">
          {item.insight?.one_line_summary || item.raw_summary}
        </p>
      </div>

      {/* Footer details */}
      <div className="mt-4 pt-4 border-t border-slate-800/60 flex items-center justify-between gap-4">
        {/* Tags */}
        <div className="overflow-hidden">
          <TagList 
            tags={item.insight?.tags || []} 
            onTagClick={onTagClick}
          />
        </div>

        {/* Action Link shortcuts */}
        <div className="flex items-center gap-2 shrink-0">
          {/* External Source Link */}
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-slate-800/80 p-2 text-slate-400 hover:border-slate-700 hover:bg-slate-800 hover:text-white transition-all"
            title="Open Original Source"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          {/* Detail Link */}
          <Link
            href={`/items/${item.id}`}
            className="flex items-center gap-1 rounded-lg bg-slate-800 hover:bg-indigo-650 px-2.5 py-2 text-[10px] font-bold text-slate-200 hover:text-white transition-all group-hover:bg-slate-800/90"
          >
            Details <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </article>
  );
}
