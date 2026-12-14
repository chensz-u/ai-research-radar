"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Box, FileText, Github, Play, RefreshCw, RotateCcw } from "lucide-react";
import { apiGet, apiPost, demoMode } from "@/lib/api";

const providers = {
  arxiv: { name: "arXiv", Icon: FileText },
  github: { name: "GitHub", Icon: Github },
  huggingface: { name: "Hugging Face", Icon: Box },
};

type Provider = keyof typeof providers;
type State = "idle" | "running" | "success" | "failed" | "partial";
type Source = {
  source: Provider;
  status: State;
  last_run_id: string | null;
  watermark: string | null;
  last_success_at: string | null;
  error: string | null;
};
type Run = {
  id: string;
  trigger: "manual" | "scheduled" | "retry";
  started_at: string;
  finished_at: string | null;
  retry_of: string | null;
  status: State;
  results: {
    source: Provider;
    status: State;
    since: string | null;
    created: number;
    updated: number;
    skipped_duplicates: number;
    skipped_invalid: number;
    error: string | null;
  }[];
};
type Snapshot = { sources: Source[]; runs: Run[] };
type Collection = { sources: Provider[]; since?: string };

const pillColors: Record<State, string> = {
  idle: "bg-[#F5F1EB] text-[#6C6359]",
  running: "bg-[#F7E8D3] text-[#854D26]",
  success: "bg-[#E1F1E4] text-[#28593B]",
  failed: "bg-[#FBE6DE] text-[#9A3927]",
  partial: "bg-[#FAEED1] text-[#785317]",
};

const action = "inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-[#E2D7CB] bg-white px-4 py-2 text-sm font-semibold text-[#734528] transition hover:bg-[#FBF4EC] disabled:cursor-not-allowed disabled:opacity-60";

function Badge({ status }: { status: State }) {
  return <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${pillColors[status]}`}>
    {status[0].toUpperCase() + status.slice(1)}
  </span>;
}

function stamp(value: string | null) {
  return value ? new Date(value).toISOString().slice(0, 19).replace("T", " ") : "—";
}

function SourceCard({ source, checked, toggle }: {
  source: Source; checked: boolean; toggle: () => void;
}) {
  const { name, Icon } = providers[source.source];
  return (
    <article aria-label={name} className={`rounded-2xl border bg-white p-5 transition ${checked ? "border-[#CEAB8B] shadow-sm" : "border-[#EAE3DB]"}`}>
      <label className="flex cursor-pointer items-center gap-3 font-semibold">
        <span className="rounded-lg bg-[#F8EFE6] p-2 text-[#92502D]"><Icon size={19} /></span>
        {name}
        <input type="checkbox" checked={checked} onChange={toggle} aria-label={name}
          className="ml-auto size-4 shrink-0 accent-[#9E522B]" />
      </label>
      <div className="mb-4 mt-3"><Badge status={source.status} /></div>
      <dl className="space-y-2 text-sm tabular-nums">
        <div><dt className="text-xs text-[#74685B]">Last successful check</dt><dd>{stamp(source.last_success_at)}</dd></div>
        <div><dt className="text-xs text-[#74685B]">Publication watermark</dt><dd>{stamp(source.watermark)}</dd></div>
      </dl>
      {source.error && <p className="mt-3 text-sm text-[#9A3927]">{source.error}</p>}
    </article>
  );
}

function RunCard({ run, expanded, canRetry, busy, retry }: {
  run: Run; expanded: boolean; canRetry: boolean; busy: boolean; retry: () => void;
}) {
  return (
    <details open={expanded || canRetry} className="rounded-2xl border border-[#EAE3DB] bg-white px-5">
      <summary className="cursor-pointer py-4 text-sm marker:text-[#A75D34]">
        <span className="ml-1 mr-3 font-semibold capitalize">{run.trigger} · {stamp(run.started_at)}</span>
        <Badge status={run.status} />
        <code className="ml-3 text-xs text-[#74685B]" title={run.id}>#{run.id.slice(0, 8)}</code>
      </summary>
      <div className="space-y-3 border-t border-[#EEE7DE] py-4">
        {run.retry_of && <p className="text-xs text-[#74685B]">Retry of #{run.retry_of.slice(0, 8)}</p>}
        {run.results.map((row) => (
          <div key={row.source} className="rounded-xl bg-[#FAF8F5] p-4 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <strong>{providers[row.source].name}</strong><Badge status={row.status} />
              {row.since && <span className="text-xs text-[#74685B] sm:ml-auto">Since {stamp(row.since)}</span>}
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {([["New", row.created], ["Updated", row.updated], ["Duplicates", row.skipped_duplicates], ["Invalid", row.skipped_invalid]] as const)
                .map(([label, value]) => <div key={label}><dt className="text-xs text-[#74685B]">{label}</dt><dd className="font-semibold">{value}</dd></div>)}
            </dl>
            {row.error && <p className="mt-2 text-[#9A3927]">{row.error}</p>}
          </div>
        ))}
        {canRetry && <button type="button" className={action} disabled={busy} onClick={retry}>
          <RotateCcw size={15} />Retry failed sources
        </button>}
      </div>
    </details>
  );
}

export default function IngestionPage() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [selected, setSelected] = useState<Provider[]>(["arxiv", "github", "huggingface"]);
  const [since, setSince] = useState("");
  const [refreshing, setRefreshing] = useState(!demoMode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const completedRequests = useRef(0);
  const running = snapshot?.sources.some((source) => source.status === "running") ?? false;
  const busy = refreshing || submitting || running;

  useEffect(() => {
    if (!refreshing || demoMode) return;
    let ignore = false;
    const revision = completedRequests.current;
    const current = () => !ignore && revision === completedRequests.current;
    apiGet<Snapshot>("/api/ingestion/status").then((data) => {
      if (!current()) return;
      setError("");
      setSnapshot(data);
    }).catch((reason: Error) => {
      if (current()) setError(`Could not load ingestion status. ${reason.message}`);
    }).finally(() => {
      if (current()) setRefreshing(false);
    });
    return () => { ignore = true; };
  }, [refreshing]);

  async function collect(retryId?: string) {
    if (busy || demoMode || !snapshot) return;
    setSubmitting(true);
    setError("");
    try {
      const data = retryId
        ? await apiPost<Snapshot>(`/api/ingestion/runs/${encodeURIComponent(retryId)}/retry`)
        : await apiPost<Snapshot, Collection>("/api/ingestion/run", {
            sources: selected,
            ...(since ? { since: new Date(since + "Z").toISOString() } : {}),
          });
      setSnapshot(data);
      setError("");
    } catch (reason) {
      setError(`Could not complete the run. ${reason instanceof Error ? reason.message : "Refresh to check its status."}`);
    } finally {
      // A refresh started during collection may return after the completed run.
      completedRequests.current += 1;
      setRefreshing(false);
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-7">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-[#2D2A26]">Source ingestion</h1>
          <p className="mt-1 text-sm text-[#6C6359]">Check the feeds behind each report. All times are UTC.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!demoMode && <button type="button" className={action} disabled={refreshing}
            onClick={() => setRefreshing(true)}>
            <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />Refresh
          </button>}
          <Link href="/reports" className={action}>Open reports<ArrowUpRight size={16} /></Link>
        </div>
      </header>
      {demoMode && <p className="rounded-2xl border border-[#EAE3DB] bg-white p-6 text-sm">
        Demo mode is read-only. Connect to the live backend to check sources and start a run.
      </p>}
      {error && <div role="alert" className="rounded-xl border border-[#F0CDBF] bg-[#FFF3EC] p-4 text-sm text-[#922D21]">
        {error} {snapshot && "Showing the last known results."}
      </div>}
      {refreshing && !snapshot && <p role="status">Loading source status…</p>}
      {snapshot && (
        <>
          <form onSubmit={(event) => { event.preventDefault(); void collect(); }} className="space-y-4">
            <fieldset disabled={busy} className="min-w-0">
              <legend className="mb-3 text-lg font-semibold">Select sources</legend>
              <div className="grid gap-4 md:grid-cols-3">
                {snapshot.sources.map((source) => (
                  <SourceCard key={source.source} source={source} checked={selected.includes(source.source)}
                    toggle={() => setSelected((current) => current.includes(source.source)
                      ? current.filter((key) => key !== source.source)
                      : [...current, source.source])} />
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-end gap-4 rounded-2xl border border-[#EAE3DB] bg-white p-5">
                <div className="min-w-0">
                  <label htmlFor="since" className="mb-1 block text-sm font-semibold">Backfill since (UTC)</label>
                  <input id="since" type="datetime-local" max={new Date().toISOString().slice(0, 16)}
                    className="w-full min-w-0 rounded-lg border border-[#DFD5C9] px-2 py-2 text-sm" value={since}
                    onChange={(event) => setSince(event.target.value)} />
                </div>
                <div className="min-w-40 flex-1 text-sm text-[#6C6359]">
                  Leave blank to continue from each watermark. Choose an earlier time to include older items.
                </div>
                <button type="submit" disabled={selected.length === 0}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#974C28] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#803F21] disabled:cursor-not-allowed disabled:opacity-60">
                  <Play size={15} />{since ? "Start backfill" : "Start incremental run"}
                </button>
              </div>
            </fieldset>
          </form>
          {(submitting || running) && <p role="status" className="text-sm text-[#854D26]">
            {submitting ? "Collecting items and updating reports…" : "An ingestion run is active. Refresh to see progress."}
          </p>}
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Recent runs</h2>
            {!snapshot.runs.length && <p className="text-sm text-[#6C6359]">No runs yet. Select sources above to start collecting items.</p>}
            {snapshot.runs.map((run, index) => (
              <RunCard key={run.id} run={run} expanded={index === 0} busy={busy}
                canRetry={snapshot.sources.some((source) => source.status === "failed" && source.last_run_id === run.id)}
                retry={() => void collect(run.id)} />
            ))}
          </section>
        </>
      )}
    </div>
  );
}
