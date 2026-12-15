"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Copy, FileText, RefreshCw } from "lucide-react";
import { apiGet, apiPost, demoMode } from "@/lib/api";
import type { ReportSummary } from "@/lib/types";

const sourceNames: Record<string, string> = { github: "GitHub", arxiv: "arXiv", huggingface: "Hugging Face" };
const scopeLabels = { preview: "Local preview", collected: "Collected items only" };
const coverage = {
  legacy: ["Legacy", "This edition predates source tracking or comes from the sample catalogue."],
  pending: ["Pending", "No items in this period yet. Some sources have not finished checking it."],
  empty: ["Empty", "All sources checked. No items matched this date."],
  failed: ["Failed", "No items found and a source failed. Retry the failed batch on the Ingestion page."],
  partial: ["Partial", "Some sources are pending or failed. A later check can produce a new edition."],
  ready: ["Ready", "All sources checked. The report includes up to ten matching entries."],
};

function ReportBody({ content }: { content: string }) {
  return <div className="space-y-3 break-words text-sm leading-7 text-stone-700">
    {content.split("\n").map((line, index) => {
      if (line.startsWith("# ")) return <h2 key={index} className="mb-4 text-2xl font-semibold leading-tight tracking-tight text-stone-900">{line.slice(2)}</h2>;
      if (line.startsWith("## ")) return <h3 key={index} className="mt-6 border-t border-stone-200 pt-4 text-lg font-semibold text-stone-900">{line.slice(3)}</h3>;
      if (!line.trim()) return null;
      const link = line.match(/(https?:\/\/[^\s)]+)\)?$/);
      const text = (link ? line.slice(0, link.index) : line).replace(/[: (]+$/, "");
      return <p key={index} className="[overflow-wrap:anywhere]">{text.replace(/^- /, "• ")} {link && (
        <a className="font-medium text-[#954c28] underline underline-offset-2" href={link[1]} target="_blank" rel="noreferrer">
          Source<ArrowUpRight className="inline h-3 w-3" />
        </a>
      )}</p>;
    })}
  </div>;
}

export default function ReportsPage() {
  const [reports, setReports] = useState<ReportSummary[]>([]);
  const [current, setCurrent] = useState<ReportSummary>();
  const [history, setHistory] = useState<ReportSummary[]>([]);
  const [archive, setArchive] = useState<ReportSummary>();
  const [day, setDay] = useState(() => new Date(Date.now() - 86400000).toISOString().slice(0,10));
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const selected = archive ?? current;
  const state = selected?.status ?? "legacy";
  const [label, detail] = coverage[state];

  useEffect(() => {
    let active = true;
    const requested = new URLSearchParams(window.location.search).get("id");
    apiGet<ReportSummary[]>("/api/reports").then(list => {
      if (!active) return;
      setReports(list);
      setCurrent(list.find(r => r.id === requested) ?? list[0]);
    }).catch(() => { if (active) setError("Could not load reports. Check the API connection."); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!current || demoMode || (current.version ?? 1) <= 1) return;
    let active = true;
    apiGet<ReportSummary[]>("/api/reports/" + encodeURIComponent(current.id) + "/versions")
      .then(list => { if (active) setHistory(list); })
      .catch(() => { if (active) setError("Version history unavailable. The current report is still readable."); });
    return () => { active = false; };
  }, [current]);

  function choose(report: ReportSummary) {
    setNotice("");
    setError("");
    setArchive(undefined);
    if (report !== current) setHistory([]);
    setCurrent(report);
    window.history.replaceState(null, "", "/reports?id=" + encodeURIComponent(report.id));
  }

  async function generate() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const next = await apiPost<ReportSummary>("/api/reports/generate", {
        report_type: "daily", period_start: day, period_end: day,
      });
      const previous = reports.find(r => r.id === next.id);
      choose(next);
      setReports([next, ...reports.filter(r => r.id !== next.id)]);
      setNotice(previous?.version === next.version
        ? "Unchanged · No duplicate edition created."
        : "Saved edition " + next.version + " for " + next.period_start + ".");
    } catch {
      setError("Could not generate the report. Check the API connection and date, then retry.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!selected) return;
    try {
      await navigator.clipboard.writeText(selected.markdown_content);
      setNotice("Copied Markdown");
    } catch {
      setError("Clipboard unavailable. Select the text to copy it.");
    }
  }

  return <div className="space-y-6">
    <section className="flex flex-wrap items-end justify-between gap-4 border-b border-[#EAE3DB] pb-5">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-widest text-[#99542f]">Daily editions · UTC</p>
        <h1 className="mt-1 text-3xl font-medium tracking-tight">Research reports</h1>
        <p className="mt-2 text-sm text-stone-600">Compare editions and check source coverage.</p>
      </div>
      {!demoMode && <form onSubmit={event => {event.preventDefault(); void generate();}} className="flex flex-wrap items-end gap-2">
        <label className="text-xs font-medium text-stone-600">Report day (UTC)
          <input className="mt-2 block rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm" type="date" required value={day} onChange={e=>setDay(e.target.value)} disabled={busy}/>
        </label>
        <button disabled={busy || !day} className="inline-flex items-center gap-2 rounded-xl bg-[#984d29] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#803e22] disabled:opacity-50">
          <RefreshCw className={"h-4 w-4 " + (busy ? "animate-spin" : "")}/>Generate report
        </button>
      </form>}
    </section>
    {error && <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">{error}</div>}
    {notice && <div role="status" className="flex items-center gap-2 text-sm text-emerald-800"><Check className="h-4 w-4"/>{notice}</div>}
    <div className="grid min-w-0 items-start gap-5 md:grid-cols-[minmax(180px,1fr)_minmax(0,2.7fr)]">
      <nav className="min-w-0 space-y-2" aria-label="Report dates">
        <p className="mb-3 text-[11px] font-bold uppercase tracking-widest text-stone-500">Report library</p>
        {!reports.length && !error && <p className="text-sm text-stone-500">{busy ? "Loading…" : "No reports yet."}</p>}
        {reports.map(report => <button key={report.id} onClick={()=>choose(report)} disabled={busy}
          aria-current={report.id === current?.id ? "page" : undefined}
          className="block w-full rounded-xl border border-[#EAE3DB] bg-white px-4 py-3 text-left hover:border-[#B77552] aria-[current=page]:border-[#B77552] aria-[current=page]:bg-[#FCF1E8]">
          <span className="flex items-center gap-1 text-xs font-semibold"><FileText className="h-4 w-4"/> {report.period_start}</span>
          <span className="mt-2 block text-xs capitalize text-stone-600">{report.report_type} · v{report.version ?? 1} · {report.item_ids.length} items</span>
          <span className="mt-1 block text-xs text-stone-500">{report.data_scope ? scopeLabels[report.data_scope] : "Scope unrecorded"}</span>
        </button>)}
      </nav>
      {selected && current && <article className="min-w-0 rounded-2xl border border-[#EAE3DB] bg-white p-5 shadow-sm sm:p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-xs">
          <label className="font-medium text-stone-600">Report version
            <select value={selected.version ?? 1} onChange={e=>{
              setArchive(history.find(r => r.version === Number(e.target.value)));
              setNotice("");
            }} className="ml-2 rounded-lg border border-stone-300 bg-white p-1.5">
              {(history.length ? history : [current]).map((entry,index)=>
                <option key={entry.version ?? 1} value={entry.version ?? 1}>v{entry.version ?? 1} {index === 0 ? "· Current" : "· Archived"}</option>)}
            </select>
          </label>
          <button className="flex items-center gap-1.5 font-medium text-[#984d29]" onClick={copy}><Copy className="h-4 w-4"/> Copy Markdown</button>
        </div>
        <div data-testid="report-coverage" className="mb-6 space-y-2 rounded-xl bg-[#FAF7F2] p-4 text-xs leading-5 text-stone-700">
          <div className="flex flex-wrap items-center gap-3">
            <strong className={state === "ready" ? "text-emerald-800" : "text-[#93421c]"}>{label}</strong>
            <span className="rounded-md bg-white px-2 py-0.5 font-medium ring-1 ring-stone-200">
              {selected.data_scope ? scopeLabels[selected.data_scope] : "Scope unrecorded"}
            </span>
            <span>{selected.item_ids.length} items</span>
            <span>{selected.period_start} – {selected.period_end} UTC</span>
          </div>
          <p>{selected.data_scope === "preview"
            ? "This edition predates the first collection run. Check Sources for sample items and entries of unknown origin."
            : detail}</p>
          <div className="flex flex-wrap items-center gap-2">
            {Object.entries(selected.source_statuses ?? {}).map(([key,value])=>
              <span key={key} className="rounded-lg border border-stone-200 bg-white px-2 py-0.5">{sourceNames[key] ?? key} {value}</span>)}
            {!demoMode && <Link className="text-[#984d29] underline" href="/ingestion">Inspect sources</Link>}
          </div>
        </div>
        <ReportBody content={selected.markdown_content}/>
        <p className="mt-6 border-t border-stone-200 pt-4 text-xs text-stone-500">Generated {new Date(selected.created_at).toUTCString()}</p>
      </article>}
    </div>
  </div>;
}
