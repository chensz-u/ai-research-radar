"use client";

import { useEffect, useState, use } from "react";
import { apiGet, apiPost } from "@/lib/api";
import { ReportSummary } from "@/lib/types";
import { 
  FileText, 
  Copy, 
  Check, 
  Sparkles, 
  Calendar, 
  PlusCircle, 
  FileEdit,
  ExternalLink,
  BookOpen
} from "lucide-react";

// Simple custom Markdown parser component that renders report sections beautifully
function MarkdownRenderer({ content }: { content: string }) {
  if (!content) return null;

  const lines = content.split("\n");
  let listItems: string[] = [];
  let inList = false;

  return (
    <div className="space-y-4 text-slate-350 text-sm leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();

        // 1. Headers
        if (trimmed.startsWith("# ")) {
          return (
            <h1 key={i} className="text-xl sm:text-2xl font-black text-white tracking-tight pt-4 pb-2 border-b border-slate-800">
              {trimmed.replace("# ", "")}
            </h1>
          );
        }
        if (trimmed.startsWith("## ")) {
          return (
            <h2 key={i} className="text-lg font-bold text-white tracking-tight pt-4 pb-1">
              {trimmed.replace("## ", "")}
            </h2>
          );
        }
        if (trimmed.startsWith("### ")) {
          return (
            <h3 key={i} className="text-sm font-extrabold text-indigo-400 uppercase tracking-wider pt-2">
              {trimmed.replace("### ", "")}
            </h3>
          );
        }

        // 2. Lists
        if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
          const listText = trimmed.substring(2);
          // Simple bold parser
          const isBold = listText.startsWith("**") && listText.includes("**: ");
          if (isBold) {
            const parts = listText.split("**: ");
            const boldPart = parts[0].replace(/\*\*/g, "");
            const normalPart = parts.slice(1).join("**: ");
            return (
              <div key={i} className="flex gap-2 pl-3 items-start my-1 text-slate-300">
                <span className="text-indigo-500 font-extrabold shrink-0 mt-1.5">•</span>
                <span>
                  <strong className="text-white font-bold">{boldPart}</strong>: {normalPart}
                </span>
              </div>
            );
          }
          return (
            <div key={i} className="flex gap-2 pl-3 items-start my-1 text-slate-350">
              <span className="text-indigo-500 font-extrabold shrink-0 mt-1.5">•</span>
              <span>{listText}</span>
            </div>
          );
        }

        // 3. Horizontal line
        if (trimmed === "---" || trimmed === "***") {
          return <hr key={i} className="border-slate-800 my-4" />;
        }

        // 4. Empty line
        if (trimmed === "") {
          return <div key={i} className="h-2" />;
        }

        // 5. Normal paragraphs
        return (
          <p key={i} className="font-medium text-slate-400">
            {trimmed}
          </p>
        );
      })}
    </div>
  );
}

export default function ReportsPage() {
  const [reports, setReports] = useState<ReportSummary[]>([]);
  const [selectedReport, setSelectedReport] = useState<ReportSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    async function loadReports() {
      try {
        setLoading(true);
        setError(null);
        const data = await apiGet<ReportSummary[]>("/api/reports");
        setReports(data);
        if (data.length > 0) {
          setSelectedReport(data[0]); // Default to latest report
        }
      } catch (err: any) {
        console.error("Failed to load reports:", err);
        setError("Error loading reports from server. Displaying offline entries.");
      } finally {
        setLoading(false);
      }
    }
    loadReports();
  }, []);

  const handleCopy = async () => {
    if (!selectedReport) return;
    try {
      await navigator.clipboard.writeText(selectedReport.markdown_content);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch (err) {
      console.error("Failed to copy report:", err);
    }
  };

  const handleGenerateReport = async () => {
    try {
      setGenerating(true);
      setError(null);
      const newReport = await apiPost<ReportSummary, {}>("/api/reports/generate", {});
      setReports((prev) => [newReport, ...prev]);
      setSelectedReport(newReport);
      alert("Successfully generated new report!");
    } catch (err) {
      console.error("Failed to generate report:", err);
      setError("Failed to trigger automated report generation. Backend may be offline.");
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-16 bg-slate-800 rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="h-96 bg-slate-800 rounded-2xl" />
          <div className="md:col-span-3 h-96 bg-slate-800 rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <p className="text-xs text-indigo-400 font-semibold tracking-wider uppercase">Periodic Synthesis</p>
          <h1 className="text-2xl font-black text-white tracking-tight mt-1 flex items-center gap-2">
            <FileText className="h-6 w-6 text-indigo-500" /> Research Reports
          </h1>
          <p className="text-xs text-slate-400 mt-1.5">
            Automated summaries compiling academic preprints, code star spikes, and domain developments.
          </p>
        </div>

        {/* Generate Report Button */}
        <button
          onClick={handleGenerateReport}
          disabled={generating}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:opacity-50 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-indigo-600/10 transition-all shrink-0 self-start sm:self-center"
        >
          {generating ? (
            <>
              <Sparkles className="h-4 w-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <PlusCircle className="h-4 w-4" />
              Generate Today's Report
            </>
          )}
        </button>
      </div>

      {/* Offline Warning */}
      {error && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-xs text-amber-400 flex items-center gap-2">
          <Sparkles className="h-4 w-4 animate-spin" />
          <span>{error}</span>
        </div>
      )}

      {/* Main split layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Left column: List of reports */}
        <div className="md:col-span-4 lg:col-span-3 space-y-3.5">
          <h3 className="text-xs font-extrabold uppercase tracking-widest text-slate-500 px-1">
            Historical Records
          </h3>
          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {reports.length === 0 ? (
              <div className="text-center py-8 rounded-xl border border-dashed border-slate-800">
                <p className="text-slate-500 text-xs font-medium">No reports generated.</p>
              </div>
            ) : (
              reports.map((rep) => {
                const isSelected = selectedReport?.id === rep.id;
                const formattedDate = new Date(rep.created_at).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                });
                return (
                  <button
                    key={rep.id}
                    onClick={() => setSelectedReport(rep)}
                    className={`w-full flex items-start gap-3 p-3.5 rounded-xl border text-left transition-all ${
                      isSelected
                        ? "bg-slate-900 border-indigo-500/40 text-white shadow-md shadow-indigo-500/5"
                        : "bg-slate-900/20 border-slate-850 text-slate-400 hover:border-slate-800 hover:bg-slate-900/40"
                    }`}
                  >
                    <div className={`mt-0.5 rounded-lg p-1.5 border shrink-0 ${
                      isSelected 
                        ? "bg-indigo-500/10 border-indigo-500/30 text-indigo-400" 
                        : "bg-slate-950/40 border-slate-800 text-slate-500"
                    }`}>
                      <FileEdit className="h-4 w-4" />
                    </div>
                    <div className="space-y-1 overflow-hidden">
                      <p className="text-xs font-bold leading-snug truncate">
                        {rep.title}
                      </p>
                      <div className="flex items-center gap-1.5 text-[9px] text-slate-500 font-semibold uppercase tracking-wider">
                        <span>{rep.report_type}</span>
                        <span>•</span>
                        <span className="flex items-center gap-0.5">
                          <Calendar className="h-2.5 w-2.5" /> {formattedDate}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right column: Selected report reader */}
        <div className="md:col-span-8 lg:col-span-9">
          {selectedReport ? (
            <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-6 sm:p-8 shadow-xl backdrop-blur-sm relative">
              {/* Floating controls */}
              <div className="absolute top-6 right-6 flex items-center gap-2">
                <button
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-800 bg-slate-950/60 hover:bg-slate-900 px-3.5 py-2 text-xs font-bold text-slate-300 hover:text-white transition-all shadow-md"
                  title="Copy Raw Markdown"
                >
                  {copySuccess ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-400" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-slate-400" />
                      Copy MD
                    </>
                  )}
                </button>
              </div>

              {/* Report Content */}
              <div className="space-y-4 max-w-none">
                {/* Meta details */}
                <div className="flex flex-wrap items-center gap-2 mb-6 text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                  <span className="rounded bg-indigo-500/10 border border-indigo-500/25 px-2 py-0.5 text-indigo-400">
                    {selectedReport.report_type}
                  </span>
                  <span>Period: {selectedReport.period_start} to {selectedReport.period_end}</span>
                  <span>•</span>
                  <span>Generated: {new Date(selectedReport.created_at).toLocaleString()}</span>
                </div>

                {/* Markdown Parser */}
                <MarkdownRenderer content={selectedReport.markdown_content} />
              </div>
            </div>
          ) : (
            <div className="text-center py-20 rounded-2xl border border-dashed border-slate-800 bg-slate-900/10 flex flex-col items-center justify-center">
              <FileText className="h-10 w-10 text-slate-650 mb-3" />
              <p className="text-slate-500 text-sm font-semibold">Select a report from the historical timeline to review.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
