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
      <div className="space-y-12 animate-pulse">
        {/* Metric Cards Skeleton */}
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-36 rounded-2xl border border-[#EAE3DB] bg-white" />
          ))}
        </div>
        {/* Two Column Layout Skeleton */}
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7 h-96 rounded-2xl border border-[#EAE3DB] bg-white" />
          <div className="lg:col-span-5 h-96 rounded-2xl border border-[#EAE3DB] bg-white" />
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
      color: "from-amber-500/10 to-orange-500/10 border-amber-200 text-amber-700",
      icon: BookOpen,
      desc: "New preprints and research papers"
    },
    {
      name: "GitHub Repos Tracked",
      value: summary.project_count_today,
      href: "/projects",
      color: "from-orange-500/10 to-red-500/10 border-orange-200 text-orange-700",
      icon: Github,
      desc: "Trending repositories & libraries"
    },
    {
      name: "Models Published Today",
      value: summary.model_count_today,
      href: "/models",
      color: "from-yellow-500/10 to-amber-500/10 border-yellow-200 text-yellow-800",
      icon: Cpu,
      desc: "VLM, LLM, and reasoning checkpoints"
    },
    {
      name: "Total Cataloged Assets",
      value: summary.total_items,
      href: "/papers",
      color: "from-stone-500/10 to-orange-500/10 border-stone-200 text-stone-700",
      icon: Database,
      desc: "All source-verified items tracked"
    }
  ];

  return (
    <div className="space-y-12">
      {/* Alert if displaying offline mode */}
      {error && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm text-amber-700 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4.5 w-4.5" />
            <span>{error}</span>
          </div>
        </div>
      )}

      {/* Grid of Metric Cards */}
      <div className="grid grid-cols-1 gap-6 sm:gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric) => (
          <Link
            key={metric.name}
            href={metric.href}
            className="group relative overflow-hidden rounded-xl border border-[#EAE3DB] bg-white p-7 transition-all duration-200 hover:border-[#DFD8D0] hover:shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#8C8375] uppercase tracking-widest">{metric.name}</span>
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl border bg-gradient-to-tr ${metric.color}`}>
                <metric.icon className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-5 flex items-baseline justify-between">
              <span className="text-3xl font-medium text-[#2C2924] tracking-tight">{metric.value}</span>
              <span className="text-xs text-[#8C8375] group-hover:text-[#A75D34] flex items-center gap-0.5 transition-colors">
                View list <ArrowUpRight className="h-3 w-3" />
              </span>
            </div>
            <p className="mt-3 text-xs text-[#7C7267] font-normal leading-relaxed">{metric.desc}</p>
          </Link>
        ))}
      </div>

      {/* Two Column Section */}
      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        {/* Top Tags - Left */}
        <div className="rounded-xl border border-[#EAE3DB] bg-white p-8 lg:col-span-7">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-lg font-medium text-[#2C2924] tracking-tight">Active Research Themes</h3>
              <p className="text-xs text-[#7C7267] font-normal mt-1 leading-normal">Most frequent tags across items tracked this week</p>
            </div>
            <span className="rounded-md bg-[#FAF7F2] border border-[#EAE3DB] px-3 py-1.5 text-[10px] font-semibold text-[#6C6359]">
              {summary.top_tags.length} Themes
            </span>
          </div>

          {/* Minimalist Visual Bar Chart */}
          <div className="space-y-5">
            {summary.top_tags.map((item) => {
              const maxCount = summary.top_tags[0]?.count || 1;
              const percentage = (item.count / maxCount) * 100;
              return (
                <div key={item.tag} className="space-y-2 group">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-sm font-medium text-[#2C2924] group-hover:text-[#A75D34] transition-colors">
                      {item.tag}
                    </span>
                    <span className="text-xs font-normal text-[#8C8375] group-hover:text-[#2C2924]">
                      {item.count} items
                    </span>
                  </div>
                  <div className="relative h-2 w-full rounded-full bg-[#FAF7F2] overflow-hidden">
                    <div 
                      className="absolute top-0 bottom-0 left-0 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-1000 ease-out"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Hot GitHub Projects - Right */}
        <div className="rounded-xl border border-[#EAE3DB] bg-white p-8 lg:col-span-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-8">
              <div>
                <h3 className="text-lg font-medium text-[#2C2924] tracking-tight">GitHub Trending</h3>
                <p className="text-xs text-[#7C7267] font-normal mt-1 leading-normal">Repositories with high star activity</p>
              </div>
              <Link 
                href="/projects" 
                className="text-xs text-[#A75D34] hover:text-[#8F4E29] flex items-center gap-0.5 font-semibold transition-colors"
              >
                View all <ChevronRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="space-y-4">
              {summary.hot_projects.map((proj) => (
                <a
                  key={proj.id}
                  href={proj.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between p-4 rounded-xl border border-[#F0EAE1] bg-[#FAF7F2] hover:border-[#DFD8D0] hover:bg-[#F5EFEB] transition-all duration-200 group"
                >
                  <div className="space-y-1.5 max-w-[70%]">
                    <p className="text-sm font-semibold text-[#2C2924] group-hover:text-[#A75D34] transition-colors truncate">
                      {proj.title}
                    </p>
                    <div className="flex items-center gap-2">
                      {proj.language && (
                        <span className="text-[11px] text-[#7C7267] font-normal">{proj.language}</span>
                      )}
                      <span className="text-[10px] text-[#DFD8D0] font-bold">•</span>
                      <span className="text-[11px] text-[#7C7267] font-normal">{(proj.stars / 1000).toFixed(1)}k stars</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-xs font-semibold text-[#A75D34]">+{proj.star_delta_7d}</span>
                    <span className="text-[9px] text-[#8C8375] font-normal">past 7 days</span>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Latest Report Section */}
      <div className="rounded-xl border border-[#EAE3DB] bg-white p-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-amber-500/10 bg-amber-500/5 text-[#A75D34] shrink-0">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-medium text-[#2C2924] tracking-tight">Latest Periodic Report</h3>
              <p className="text-sm text-[#7C7267] font-normal leading-relaxed mt-1 max-w-xl">
                AI Research Daily is generated automatically with structured takeaways and origin citations.
              </p>
              <div className="flex items-center gap-2 mt-2.5 text-[#8C8375] text-[10px]">
                <Calendar className="h-3 w-3" />
                <span>Updated Daily</span>
              </div>
            </div>
          </div>
          <div className="shrink-0 flex items-center">
            {summary.latest_report_id ? (
              <Link
                href={`/reports?id=${summary.latest_report_id}`}
                className="w-full sm:w-auto text-center px-5 py-3 rounded-xl bg-[#A75D34] hover:bg-[#8F4E29] text-xs font-semibold text-white shadow-sm shadow-[#A75D34]/5 transition-all duration-200"
              >
                Read Latest Report
              </Link>
            ) : (
              <Link
                href="/reports"
                className="w-full sm:w-auto text-center px-5 py-3 rounded-xl bg-[#A75D34] hover:bg-[#8F4E29] text-xs font-semibold text-white shadow-sm shadow-[#A75D34]/5 transition-all duration-200"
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
