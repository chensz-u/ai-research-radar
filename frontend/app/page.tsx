"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { apiGet } from "@/lib/api";
import { DashboardSummary } from "@/lib/types";
import { 
  BookOpen, 
  Github, 
  Cpu, 
  Database,
  ArrowUpRight,
  Sparkles,
  FileText,
  Calendar,
  ChevronRight
} from "lucide-react";

export default function Dashboard() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDashboard() {
      try {
        setLoading(true);
        const summary = await apiGet<DashboardSummary>("/api/dashboard/summary");
        setData(summary);
      } catch (err: any) {
        console.error("Failed to load dashboard summary:", err);
        setError("Unable to load overview summary. Displaying offline data.");
      } finally {
        setLoading(false);
      }
    }
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-8 animate-pulse">
        {/* Metric Cards Skeleton */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 rounded-2xl border border-slate-800 bg-slate-900/30" />
          ))}
        </div>
        {/* Two Column Layout Skeleton */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 h-96 rounded-2xl border border-slate-800 bg-slate-900/30" />
          <div className="lg:col-span-5 h-96 rounded-2xl border border-slate-800 bg-slate-900/30" />
        </div>
      </div>
    );
  }

  // Fallback to offline defaults if fetch failed and no data
  const summary = data || {
    paper_count_today: 0,
    project_count_today: 0,
    model_count_today: 0,
    total_items: 0,
    top_tags: [],
    hot_projects: [],
    latest_report_id: null
  };

  const metrics = [
    {
      name: "Papers Ingested Today",
      value: summary.paper_count_today,
      href: "/papers",
      color: "from-blue-500/20 to-cyan-500/20 border-blue-500/30 text-blue-400",
      icon: BookOpen,
      desc: "New preprints and research papers"
    },
    {
      name: "GitHub Repos Tracked",
      value: summary.project_count_today,
      href: "/projects",
      color: "from-indigo-500/20 to-violet-500/20 border-indigo-500/30 text-indigo-400",
      icon: Github,
      desc: "Trending repositories & libraries"
    },
    {
      name: "Models Published Today",
      value: summary.model_count_today,
      href: "/models",
      color: "from-pink-500/20 to-rose-500/20 border-pink-500/30 text-rose-400",
      icon: Cpu,
      desc: "VLM, LLM, and reasoning checkpoints"
    },
    {
      name: "Total Cataloged Assets",
      value: summary.total_items,
      href: "/papers",
      color: "from-emerald-500/20 to-teal-500/20 border-emerald-500/30 text-emerald-400",
      icon: Database,
      desc: "All source-verified items tracked"
    }
  ];

  return (
    <div className="space-y-8">
      {/* Alert if displaying offline mode */}
      {error && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm text-amber-400 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4.5 w-4.5 animate-spin" />
            <span>{error}</span>
          </div>
        </div>
      )}

      {/* Grid of Metric Cards */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric) => (
          <Link
            key={metric.name}
            href={metric.href}
            className="group relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/40 p-6 shadow-xl backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-slate-700/80 hover:bg-slate-900/60"
          >
            <div className="absolute inset-0 bg-gradient-to-br opacity-0 transition-opacity duration-500 group-hover:opacity-100 -z-10 blur-xl filter" style={{ background: `radial-gradient(circle, rgba(99, 102, 241, 0.05) 0%, transparent 70%)` }} />
            
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">{metric.name}</span>
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl border bg-gradient-to-tr ${metric.color}`}>
                <metric.icon className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4 flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-white tracking-tight">{metric.value}</span>
              <span className="text-xs text-slate-500 group-hover:text-slate-300 flex items-center gap-0.5 transition-colors">
                View list <ArrowUpRight className="h-3 w-3" />
              </span>
            </div>
            <p className="mt-2 text-xs text-slate-500 leading-normal">{metric.desc}</p>
          </Link>
        ))}
      </div>

      {/* Two Column Section */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Top Tags - Left */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-6 shadow-xl backdrop-blur-sm lg:col-span-7">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">Active Research Themes</h3>
              <p className="text-xs text-slate-500 mt-0.5">Most frequent tags across items tracked this week</p>
            </div>
            <span className="rounded-full bg-slate-800 px-2.5 py-1 text-[10px] font-medium text-slate-300">
              {summary.top_tags.length} Themes
            </span>
          </div>

          {/* Premium CSS-based Visual Bar Chart */}
          <div className="space-y-4">
            {summary.top_tags.map((item, index) => {
              const maxCount = summary.top_tags[0]?.count || 1;
              const percentage = (item.count / maxCount) * 100;
              return (
                <div key={item.tag} className="space-y-1.5 group">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-300 group-hover:text-indigo-400 transition-colors">
                      {item.tag}
                    </span>
                    <span className="font-bold text-slate-400 group-hover:text-slate-200">
                      {item.count} items
                    </span>
                  </div>
                  <div className="relative h-2 w-full rounded-full bg-slate-950 overflow-hidden">
                    <div 
                      className="absolute top-0 bottom-0 left-0 rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-1000 ease-out shadow-[0_0_12px_rgba(99,102,241,0.4)]"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Hot GitHub Projects - Right */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-6 shadow-xl backdrop-blur-sm lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-base font-bold text-white tracking-tight">GitHub Trending</h3>
                <p className="text-xs text-slate-500 mt-0.5">Repositories with high star activity</p>
              </div>
              <Link 
                href="/projects" 
                className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-0.5 font-semibold transition-colors"
              >
                View all <ChevronRight className="h-4.5 w-4.5" />
              </Link>
            </div>

            <div className="space-y-4.5">
              {summary.hot_projects.map((proj) => (
                <a
                  key={proj.id}
                  href={proj.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-3 rounded-xl border border-slate-800/60 bg-slate-950/40 hover:border-slate-700/60 hover:bg-slate-900/40 transition-all duration-200 group"
                >
                  <div className="space-y-0.5 max-w-[70%]">
                    <p className="text-xs font-bold text-slate-200 group-hover:text-indigo-400 transition-colors truncate">
                      {proj.title}
                    </p>
                    <div className="flex items-center gap-2">
                      {proj.language && (
                        <span className="text-[10px] text-slate-500 font-semibold">{proj.language}</span>
                      )}
                      <span className="text-[10px] text-slate-600 font-bold">•</span>
                      <span className="text-[10px] text-slate-500">{(proj.stars / 1000).toFixed(1)}k stars</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-xs font-bold text-emerald-400">+{proj.star_delta_7d}</span>
                    <span className="text-[9px] text-slate-500 font-medium">past 7 days</span>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Latest Report Section */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/30 p-6 shadow-xl backdrop-blur-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-indigo-500/20 bg-indigo-500/5 text-indigo-400 shrink-0">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">Latest Periodic Report</h3>
              <p className="text-xs text-slate-400 mt-1">
                AI Research Daily is generated automatically with structured takeaways and origin citations.
              </p>
              <div className="flex items-center gap-2 mt-2 text-slate-500 text-[10px]">
                <Calendar className="h-3 w-3" />
                <span>Updated Daily</span>
              </div>
            </div>
          </div>
          <div className="shrink-0 flex items-center">
            {summary.latest_report_id ? (
              <Link
                href={`/reports?id=${summary.latest_report_id}`}
                className="w-full sm:w-auto text-center px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white shadow-lg shadow-indigo-600/20 transition-all duration-200"
              >
                Read Latest Report
              </Link>
            ) : (
              <Link
                href="/reports"
                className="w-full sm:w-auto text-center px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white shadow-lg shadow-indigo-600/20 transition-all duration-200"
              >
                Go to Reports
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
