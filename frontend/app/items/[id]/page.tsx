"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { apiGet } from "@/lib/api";
import { ItemSummary } from "@/lib/types";
import TagList from "@/components/items/TagList";
import { 
  ArrowLeft, 
  ExternalLink, 
  Calendar, 
  Brain, 
  AlertTriangle, 
  Target, 
  FileText,
  Clock,
  Sparkles
} from "lucide-react";

interface ItemDetailProps {
  params: Promise<{ id: string }>;
}

export default function ItemDetail({ params }: ItemDetailProps) {
  const { id } = use(params);
  const [item, setItem] = useState<ItemSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDetail() {
      try {
        setLoading(true);
        setError(null);
        const data = await apiGet<ItemSummary>(`/api/items/${id}`);
        setItem(data);
      } catch (err) {
        console.error("Failed to load item detail:", err);
        setItem(null);
        setError("Could not load this record. Check the link or the API connection.");
      } finally {
        setLoading(false);
      }
    }
    fetchDetail();
  }, [id]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-24 bg-white border border-[#EAE3DB] rounded-xl" />
        <div className="h-20 bg-white border border-[#EAE3DB] rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 h-96 bg-white border border-[#EAE3DB] rounded-2xl" />
          <div className="h-96 bg-white border border-[#EAE3DB] rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="text-center py-20 rounded-2xl border border-dashed border-[#EAE3DB] bg-white">
        <p className="text-[#8C8375] font-semibold text-sm">{error ?? "Item not found."}</p>
        <Link href="/" className="mt-4 inline-flex items-center gap-2 text-xs text-[#A75D34] hover:text-[#8F4E29] font-semibold underline">
          <ArrowLeft className="h-3 w-3" /> Back to Dashboard
        </Link>
      </div>
    );
  }

  const publishedDate = item.published_at 
    ? new Date(item.published_at).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  return (
    <div className="space-y-8">
      {/* Back Button */}
      <div>
        <Link 
          href={item.item_type === "paper" ? "/papers" : item.item_type === "project" ? "/projects" : "/models"}
          className="inline-flex items-center gap-2 rounded-xl border border-[#EAE3DB] bg-white px-3.5 py-2 text-xs font-semibold text-[#6C6359] hover:bg-[#FAF7F2] hover:text-[#2D2A26] transition-all"
        >
          <ArrowLeft className="h-4 w-4" /> Back to list
        </Link>
      </div>

      {/* Offline cache warning */}
      {error && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-xs text-amber-700 flex items-center gap-2">
          <Sparkles className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Header Info */}
      <div className="rounded-2xl border border-[#EAE3DB] bg-white p-6 sm:p-8 relative overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <span className="rounded bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#A75D34]">
            {item.item_type}
          </span>
          <span className="rounded border border-[#EAE3DB] bg-[#FAF7F2] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#6C6359]">
            {item.source.name}
          </span>
          {publishedDate && (
            <span className="flex items-center gap-1.5 text-[11px] text-[#8C8375] font-normal tracking-wide">
              <Calendar className="h-3.5 w-3.5 opacity-80" />
              {publishedDate}
            </span>
          )}
        </div>

        <h1 className="text-2xl sm:text-3xl font-semibold text-[#2C2924] tracking-tight leading-tight mb-4">
          {item.title}
        </h1>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#FAF7F2]">
          <div className="flex flex-wrap gap-2">
            <TagList tags={item.insight?.tags || []} />
          </div>
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 rounded-xl bg-[#A75D34] hover:bg-[#8F4E29] px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-[#A75D34]/5 transition-all duration-200"
          >
            Visit Original Source <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Panel: AI Insights (Col span 8) */}
        <div className="lg:col-span-8 space-y-6">
          {/* AI One-line summary */}
          {item.insight && (
            <div className="rounded-2xl border border-amber-500/20 bg-amber-500/5 p-6 relative overflow-hidden">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-[#A75D34] flex items-center gap-1.5 mb-3.5">
                <Brain className="h-4 w-4" /> AI Takeaway
              </h3>
              <p className="text-base font-medium text-[#2D2A26] leading-relaxed">
                {item.insight.one_line_summary}
              </p>
            </div>
          )}

          {/* Key Contributions & Core takeaways */}
          <div className="rounded-2xl border border-[#EAE3DB] bg-white p-6">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#8C8375] flex items-center gap-1.5 mb-4 border-b border-[#FAF7F2] pb-3">
              <FileText className="h-4 w-4 text-[#A75D34]" /> Key Contributions
            </h3>
            {item.insight?.key_points && item.insight.key_points.length > 0 ? (
              <ul className="space-y-3.5">
                {item.insight.key_points.map((point, index) => (
                  <li key={index} className="flex gap-3 text-sm text-[#6C6359] leading-relaxed font-normal">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#FAF7F2] text-[10px] font-semibold text-[#A75D34] border border-[#EAE3DB]">
                      {index + 1}
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#8C8375] italic">No AI insights generated yet. Ingesting content.</p>
            )}
          </div>

          {/* Raw Abstract / Summary */}
          <div className="rounded-2xl border border-[#EAE3DB] bg-white p-6">
            <h3 className="text-xs font-semibold uppercase tracking-widest text-[#8C8375] flex items-center gap-1.5 mb-4 border-b border-[#FAF7F2] pb-3">
              <FileText className="h-4 w-4 text-[#A75D34]" /> Original Summary
            </h3>
            <p className="text-sm text-[#6C6359] leading-relaxed whitespace-pre-line font-normal">
              {item.raw_summary}
            </p>
          </div>
        </div>

        {/* Right Panel: Metadata & Scores (Col span 4) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Analysis Ratings */}
          {item.insight && (
            <div className="rounded-2xl border border-[#EAE3DB] bg-white p-6">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-[#8C8375] mb-4 border-b border-[#FAF7F2] pb-3">
                Radar Scores
              </h3>
              <div className="space-y-5">
                {/* Impact score */}
                {item.insight.impact_score !== null && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-[#6C6359] font-medium">Potential Impact</span>
                      <span className="text-[#C95B50] font-bold">{item.insight.impact_score}/100</span>
                    </div>
                    <div className="relative h-1.5 w-full rounded-full bg-[#FAF7F2] overflow-hidden">
                      <div className="h-full rounded-full bg-[#C95B50]" style={{ width: `${item.insight.impact_score}%` }} />
                    </div>
                  </div>
                )}
                {/* Maturity score */}
                {item.insight.maturity_score !== null && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-[#6C6359] font-medium">Technical Maturity</span>
                      <span className="text-[#B45309] font-bold">{item.insight.maturity_score}/100</span>
                    </div>
                    <div className="relative h-1.5 w-full rounded-full bg-[#FAF7F2] overflow-hidden">
                      <div className="h-full rounded-full bg-[#B45309]" style={{ width: `${item.insight.maturity_score}%` }} />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Risks and Limitations (Critical) */}
          {item.insight?.risk_notes && item.insight.risk_notes.length > 0 && (
            <div className="rounded-2xl border border-orange-500/20 bg-orange-500/5 p-6">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-[#A75D34] flex items-center gap-1.5 mb-3">
                <AlertTriangle className="h-4.5 w-4.5" /> Limitations & Risks
              </h3>
              <ul className="space-y-2">
                {item.insight.risk_notes.map((note, index) => (
                  <li key={index} className="flex gap-2 text-xs text-[#A75D34] leading-relaxed font-normal">
                    <span className="shrink-0 font-bold">•</span>
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Target Audience */}
          {item.insight?.target_audience && item.insight.target_audience.length > 0 && (
            <div className="rounded-2xl border border-[#EAE3DB] bg-white p-6">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-[#8C8375] flex items-center gap-1.5 mb-3.5">
                <Target className="h-4 w-4 text-[#A75D34]" /> Target Audience
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {item.insight.target_audience.map((aud) => (
                  <span key={aud} className="rounded bg-[#FAF7F2] px-2.5 py-1 text-[10px] font-semibold text-[#6C6359] border border-[#EAE3DB]">
                    {aud}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* AI Execution Details */}
          {item.insight && (
            <div className="rounded-2xl border border-[#EAE3DB] bg-[#FFFFFF] p-4 text-[10px] text-[#8C8375] space-y-1">
              <div className="flex items-center gap-1.5 font-semibold">
                <Clock className="h-3 w-3 opacity-85" />
                <span>Generated via {item.insight.llm_model}</span>
              </div>
              <p>Processed: {new Date(item.insight.generated_at).toLocaleString()}</p>
              <p>Data origin · {item.data_origin === "seed" ? "Sample catalogue" : item.data_origin === "collected" ? "Collected from source" : "Untracked"}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
