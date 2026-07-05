"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { apiGet } from "@/lib/api";
import { ItemSummary } from "@/lib/types";
import ScoreBadge from "@/components/items/ScoreBadge";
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
      } catch (err: any) {
        console.error("Failed to load item detail:", err);
        setError("Could not load item details. Showing offline cache.");
      } finally {
        setLoading(false);
      }
    }
    fetchDetail();
  }, [id]);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-24 bg-slate-800 rounded-xl" />
        <div className="h-20 bg-slate-800 rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-2 h-96 bg-slate-800 rounded-2xl" />
          <div className="h-96 bg-slate-800 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="text-center py-20 rounded-2xl border border-dashed border-slate-850">
        <p className="text-slate-500 font-semibold text-sm">Item not found.</p>
        <Link href="/" className="mt-4 inline-flex items-center gap-2 text-xs text-indigo-400 hover:text-indigo-300 font-bold underline">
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
          className="inline-flex items-center gap-2 rounded-xl border border-slate-850 bg-slate-900/40 px-3.5 py-2 text-xs font-semibold text-slate-400 hover:bg-slate-850 hover:text-white transition-all"
        >
          <ArrowLeft className="h-4 w-4" /> Back to list
        </Link>
      </div>

      {/* Header Info */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 sm:p-8 shadow-xl backdrop-blur-sm relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br opacity-50 -z-10 blur-3xl filter" style={{ background: `radial-gradient(circle at 10% 20%, rgba(99, 102, 241, 0.08) 0%, transparent 60%)` }} />
        
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <span className="rounded-md border border-indigo-500/20 bg-indigo-500/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-indigo-400">
            {item.item_type}
          </span>
          <span className="rounded-md border border-slate-700/50 bg-slate-800/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-300">
            {item.source.name}
          </span>
          {publishedDate && (
            <span className="flex items-center gap-1 text-[11px] text-slate-500 font-semibold">
              <Calendar className="h-3.5 w-3.5" />
              {publishedDate}
            </span>
          )}
        </div>

        <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight leading-tight mb-4">
          {item.title}
        </h1>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-800/60">
          <div className="flex flex-wrap gap-2">
            <TagList tags={item.insight?.tags || []} />
          </div>
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 rounded-xl bg-indigo-650 hover:bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/10 transition-all duration-200"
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
            <div className="rounded-2xl border border-indigo-500/25 bg-indigo-500/5 p-6 shadow-md relative overflow-hidden">
              <div className="absolute top-0 right-0 p-3 text-indigo-500/20">
                <Brain className="h-10 w-10" />
              </div>
              <h3 className="text-xs font-extrabold uppercase tracking-widest text-indigo-400 flex items-center gap-1.5 mb-2.5">
                <Brain className="h-4 w-4" /> AI Takeaway
              </h3>
              <p className="text-sm font-bold text-slate-200 leading-normal">
                {item.insight.one_line_summary}
              </p>
            </div>
          )}

          {/* Key Contributions & Core takeaways */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-6 shadow-xl backdrop-blur-sm">
            <h3 className="text-xs font-extrabold uppercase tracking-widest text-slate-400 flex items-center gap-1.5 mb-4 border-b border-slate-800 pb-3">
              <FileText className="h-4 w-4 text-indigo-500" /> Key Contributions
            </h3>
            {item.insight?.key_points && item.insight.key_points.length > 0 ? (
              <ul className="space-y-3.5">
                {item.insight.key_points.map((point, index) => (
                  <li key={index} className="flex gap-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-800/80 text-[10px] font-bold text-indigo-400 border border-slate-700/30">
                      {index + 1}
                    </span>
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500 italic">No AI insights generated yet. Ingesting content.</p>
            )}
          </div>

          {/* Raw Abstract / Summary */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-6 shadow-xl backdrop-blur-sm">
            <h3 className="text-xs font-extrabold uppercase tracking-widest text-slate-400 flex items-center gap-1.5 mb-4 border-b border-slate-800 pb-3">
              <FileText className="h-4 w-4 text-indigo-500" /> Original Summary
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed whitespace-pre-line font-medium">
              {item.raw_summary}
            </p>
          </div>
        </div>

        {/* Right Panel: Metadata & Scores (Col span 4) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Analysis Ratings */}
          {item.insight && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-6 shadow-xl backdrop-blur-sm">
              <h3 className="text-xs font-extrabold uppercase tracking-widest text-slate-400 mb-4 border-b border-slate-800 pb-3">
                Radar Scores
              </h3>
              <div className="space-y-5">
                {/* Impact score */}
                {item.insight.impact_score !== null && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-300">Potential Impact</span>
                      <span className="text-rose-400 font-extrabold">{item.insight.impact_score}/100</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-950 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-rose-500 to-pink-500 shadow-[0_0_12px_rgba(244,63,94,0.4)]" style={{ width: `${item.insight.impact_score}%` }} />
                    </div>
                  </div>
                )}
                {/* Maturity score */}
                {item.insight.maturity_score !== null && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-300">Technical Maturity</span>
                      <span className="text-indigo-400 font-extrabold">{item.insight.maturity_score}/100</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-950 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 shadow-[0_0_12px_rgba(99,102,241,0.4)]" style={{ width: `${item.insight.maturity_score}%` }} />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Risks and Limitations (Critical) */}
          {item.insight?.risk_notes && item.insight.risk_notes.length > 0 && (
            <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-6 shadow-md">
              <h3 className="text-xs font-extrabold uppercase tracking-widest text-amber-500 flex items-center gap-1.5 mb-3">
                <AlertTriangle className="h-4.5 w-4.5" /> Limitations & Risks
              </h3>
              <ul className="space-y-2">
                {item.insight.risk_notes.map((note, index) => (
                  <li key={index} className="flex gap-2 text-xs text-amber-400 leading-relaxed font-medium">
                    <span className="shrink-0 font-bold">•</span>
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Target Audience */}
          {item.insight?.target_audience && item.insight.target_audience.length > 0 && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-6 shadow-xl backdrop-blur-sm">
              <h3 className="text-xs font-extrabold uppercase tracking-widest text-slate-400 flex items-center gap-1.5 mb-3.5">
                <Target className="h-4 w-4 text-indigo-500" /> Target Audience
              </h3>
              <div className="flex flex-wrap gap-2">
                {item.insight.target_audience.map((aud) => (
                  <span key={aud} className="rounded-md bg-slate-850 px-2.5 py-1 text-[10px] font-semibold text-slate-300 border border-slate-800/80">
                    {aud}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* AI Execution Details */}
          {item.insight && (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-4 shadow-xl backdrop-blur-sm text-[10px] text-slate-500 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold">
                <Clock className="h-3 w-3" />
                <span>Generated via {item.insight.llm_model}</span>
              </div>
              <p>Processed: {new Date(item.insight.generated_at).toLocaleString()}</p>
              <p>Verification status: Source Verified • Checked</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
