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
    if (name.includes("arxiv")) return "bg-[#FDF2F0] border-[#FADCD8] text-[#C95B50]";
    if (name.includes("github")) return "bg-[#F4F4F5] border-[#E4E4E7] text-[#52525B]";
    if (name.includes("hugging")) return "bg-[#FFF9E6] border-[#FCE8B2] text-[#B45309]";
    return "bg-[#FAF7F2] border-[#EAE3DB] text-[#6C6359]";
  };

  return (
    <article className="group relative flex flex-col justify-between overflow-hidden rounded-xl border border-[#EAE3DB] bg-white p-5 transition-all duration-200 hover:border-[#DFD8D0] hover:shadow-sm">
      <div>
        {/* Card Header metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2">
            {/* Source badge */}
            <span className={`rounded border px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider ${getSourceStyle(item.source.name)}`}>
              {item.source.name}
            </span>
            <span className="text-[10px] text-[#786451]">{item.data_origin === "collected" ? "Collected" : item.data_origin === "seed" ? "Sample" : "Untracked"}</span>
            {/* Published date */}
            {publishedDate && (
              <span className="flex items-center gap-1 text-[10px] text-[#8C8375] font-normal tracking-wide">
                <Calendar className="h-3 w-3 opacity-80" />
                {publishedDate}
              </span>
            )}
          </div>

          {/* Scores */}
          <div className="flex items-center gap-1">
            {item.insight && (
              <>
                <ScoreBadge score={item.insight.impact_score} label="Impact" />
                <ScoreBadge score={item.insight.maturity_score} label="Maturity" />
              </>
            )}
          </div>
        </div>

        {/* Title */}
        <Link href={`/items/${item.id}`} className="block mb-2.5 group">
          <h3 className="text-base font-semibold text-[#2C2924] leading-snug tracking-tight hover:text-[#A75D34] transition-colors line-clamp-2">
            {item.title}
          </h3>
        </Link>

        {/* Summary */}
        <p className="text-[13px] text-[#7C7267] leading-relaxed font-normal mb-5 line-clamp-3">
          {item.insight?.one_line_summary || item.raw_summary}
        </p>
      </div>

      {/* Footer details */}
      <div className="mt-2 pt-4 border-t border-[#FAF7F2] flex items-center justify-between gap-3">
        {/* Tags */}
        <div className="overflow-hidden">
          <TagList 
            tags={item.insight?.tags || []} 
            onTagClick={onTagClick}
          />
        </div>

        {/* Action Link shortcuts */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* External Source Link */}
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-[#EAE3DB] p-1.5 text-[#8C8375] hover:border-[#DFD8D0] hover:bg-[#FAF7F2] hover:text-[#2D2A26] transition-all"
            title="Open Original Source"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>

          {/* Detail Link */}
          <Link
            href={`/items/${item.id}`}
            className="flex items-center gap-1 rounded-lg bg-[#FAF7F2] border border-[#E2DCD5] hover:border-[#A75D34] hover:bg-[#F5EFEB] px-2.5 py-1.5 text-[10px] font-semibold text-[#6C6359] hover:text-[#A75D34] transition-all"
          >
            Details <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </article>
  );
}
