"use client";

import { useEffect, useState } from "react";
import { apiGet, apiPost } from "@/lib/api";
import { ReportSummary } from "@/lib/types";
import { 
  FileText, 
  Copy, 
  Check, 
  Sparkles, 
  Calendar, 
  PlusCircle, 
  FileEdit
} from "lucide-react";

// Simple custom Markdown parser component that renders report sections beautifully in warm light theme
function MarkdownRenderer({ content }: { content: string }) {
  if (!content) return null;

  const lines = content.split("\n");

  return (
    <div className="space-y-4 text-[#6C6359] text-sm leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();

        // 1. Headers
        if (trimmed.startsWith("# ")) {
          return (
            <h1 key={i} className="text-xl sm:text-2xl font-semibold text-[#2D2A26] tracking-tight pt-5 pb-2 border-b border-[#EAE3DB]">
              {trimmed.replace("# ", "")}
            </h1>
          );
        }
        if (trimmed.startsWith("## ")) {
          return (
            <h2 key={i} className="text-lg sm:text-xl font-semibold text-[#2D2A26] tracking-tight pt-5 pb-1">
              {trimmed.replace("## ", "")}
            </h2>
          );
        }
        if (trimmed.startsWith("### ")) {
          return (
            <h3 key={i} className="text-xs font-semibold text-[#A75D34] uppercase tracking-widest pt-3">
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
              <div key={i} className="flex gap-2 pl-3 items-start my-1 text-[#2D2A26]">
                <span className="text-[#A75D34] font-extrabold shrink-0 mt-1.5">•</span>
                <span>
                  <strong className="text-[#2D2A26] font-semibold">{boldPart}</strong>: <span className="text-[#6C6359] font-normal">{normalPart}</span>
                </span>
              </div>
            );
          }
          return (
            <div key={i} className="flex gap-2 pl-3 items-start my-1 text-[#6C6359] font-normal">
              <span className="text-[#A75D34] font-extrabold shrink-0 mt-1.5">•</span>
              <span>{listText}</span>
            </div>
          );
        }

        // 3. Horizontal line
        if (trimmed === "---" || trimmed === "***") {
          return <hr key={i} className="border-[#EAE3DB] my-4" />;
        }

        // 4. Empty line
        if (trimmed === "") {
          return <div key={i} className="h-2" />;
        }

        // 5. Normal paragraphs
        return (
          <p key={i} className="text-sm text-[#6C6359] font-normal leading-relaxed">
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
      } catch (err) {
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
      const newReport = await apiPost<ReportSummary, Record<string, never>>("/api/reports/generate", {});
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
        <div className="h-16 bg-white border border-[#EAE3DB] rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="h-96 bg-white border border-[#EAE3DB] rounded-2xl" />
          <div className="md:col-span-3 h-96 bg-white border border-[#EAE3DB] rounded-2xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#EAE3DB] pb-5">
        <div>
          <p className="text-[10px] text-[#A75D34] font-bold tracking-widest uppercase">Periodic Synthesis</p>
          <h1 className="text-3xl font-medium text-[#2C2924] tracking-tight mt-1">
            Research Reports
          </h1>
          <p className="text-sm text-[#7C7267] font-normal leading-relaxed mt-2 max-w-2xl">
            Automated summaries compiling academic preprints, code star spikes, and domain developments.
          </p>
        </div>

        {/* Generate Report Button */}
        <button
          onClick={handleGenerateReport}
          disabled={generating}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#A75D34] hover:bg-[#8F4E29] disabled:bg-[#EAE3DB] disabled:opacity-50 px-4 py-2.5 text-xs font-semibold text-white shadow-sm shadow-[#A75D34]/5 transition-all shrink-0 self-start sm:self-center"
        >
          {generating ? (
            <>
              <Sparkles className="h-4 w-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <PlusCircle className="h-4 w-4" />
              Generate Today&apos;s Report
            </>
          )}
        </button>
      </div>

      {/* Offline Warning */}
      {error && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-xs text-amber-700 flex items-center gap-2">
          <Sparkles className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}

      {/* Main split layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Left column: List of reports */}
        <div className="md:col-span-4 lg:col-span-3 space-y-3.5">
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#8C8375] px-1">
            Historical Records
          </h3>
          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
            {reports.length === 0 ? (
              <div className="text-center py-8 rounded-xl border border-dashed border-[#EAE3DB] bg-white">
                <p className="text-[#8C8375] text-xs font-medium">No reports generated.</p>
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
                        ? "bg-white border-[#A75D34] text-[#2D2A26] shadow-sm"
                        : "bg-white border-[#EAE3DB] text-[#6C6359] hover:border-[#DFD8D0] hover:bg-[#FAF7F2]"
                    }`}
                  >
                    <div className={`mt-0.5 rounded-lg p-1.5 border shrink-0 ${
                      isSelected 
                        ? "bg-[#FFF9E6] border-[#FCE8B2] text-[#B45309]" 
                        : "bg-[#FAF7F2] border-[#EAE3DB] text-[#8C8375]"
                    }`}>
                      <FileEdit className="h-4 w-4" />
                    </div>
                    <div className="space-y-1 overflow-hidden">
                      <p className="text-xs font-bold leading-snug truncate">
                        {rep.title}
                      </p>
                      <div className="flex items-center gap-1.5 text-[9px] text-[#8C8375] font-semibold uppercase tracking-wider">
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
            <div className="rounded-2xl border border-[#EAE3DB] bg-white p-6 sm:p-8 relative">
              {/* Floating controls */}
              <div className="absolute top-6 right-6 flex items-center gap-2">
                <button
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded-xl border border-[#EAE3DB] bg-[#FAF7F2] hover:bg-[#F5EFEB] px-3.5 py-2 text-xs font-semibold text-[#6C6359] hover:text-[#2D2A26] transition-all shadow-sm"
                  title="Copy Raw Markdown"
                >
                  {copySuccess ? (
                    <>
                      <Check className="h-4 w-4 text-[#A75D34]" />
                      Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-[#8C8375]" />
                      Copy MD
                    </>
                  )}
                </button>
              </div>

              {/* Report Content */}
              <div className="space-y-4 max-w-none">
                {/* Meta details */}
                <div className="flex flex-wrap items-center gap-2 mb-6 text-[10px] text-[#8C8375] font-bold uppercase tracking-wider">
                  <span className="rounded bg-[#FAF7F2] border border-[#EAE3DB] px-2 py-0.5 text-[#A75D34]">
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
            <div className="text-center py-20 rounded-2xl border border-dashed border-[#EAE3DB] bg-[#FAF7F2]/50 flex flex-col items-center justify-center">
              <FileText className="h-10 w-10 text-[#8C8375] mb-3" />
              <p className="text-[#8C8375] text-sm font-semibold">Select a report from the historical timeline to review.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
