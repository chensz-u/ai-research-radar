"use client";

import { usePathname } from "next/navigation";
import { Menu, Search, Bell, Radio } from "lucide-react";

interface HeaderProps {
  onMenuClick: () => void;
}

export default function Header({ onMenuClick }: HeaderProps) {
  const pathname = usePathname();

  // Simple title resolver
  const getPageTitle = () => {
    if (pathname === "/") return "Overview Dashboard";
    if (pathname.startsWith("/papers")) return "Academic Papers";
    if (pathname.startsWith("/projects")) return "GitHub Projects";
    if (pathname.startsWith("/models")) return "Model Releases";
    if (pathname.startsWith("/reports")) return "Research Reports";
    if (pathname.startsWith("/items")) return "Research Detail";
    return "AI Research Radar";
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-800 bg-slate-950/80 px-6 backdrop-blur-md">
      {/* Left side: Menu toggle & Page Title */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-6 w-6" />
        </button>
        <div>
          <h2 className="text-lg font-bold text-white tracking-tight">{getPageTitle()}</h2>
        </div>
      </div>

      {/* Right side: Mock actions to make it look premium */}
      <div className="flex items-center gap-4">
        {/* Live status badge */}
        <div className="hidden sm:flex items-center gap-2 rounded-full border border-indigo-500/20 bg-indigo-500/5 px-3 py-1 text-xs font-semibold text-indigo-400">
          <Radio className="h-3 w-3 animate-pulse" />
          <span>Real-time Ingestion</span>
        </div>

        {/* Action icons */}
        <div className="flex items-center gap-1.5">
          <button className="rounded-xl p-2 text-slate-400 hover:bg-slate-800/80 hover:text-slate-100 transition-colors">
            <Search className="h-4.5 w-4.5" />
          </button>
          <button className="relative rounded-xl p-2 text-slate-400 hover:bg-slate-800/80 hover:text-slate-100 transition-colors">
            <Bell className="h-4.5 w-4.5" />
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-indigo-500 ring-2 ring-slate-950" />
          </button>
        </div>

        {/* User avatar mockup */}
        <div className="h-8 w-8 rounded-xl border border-slate-700 bg-slate-800 flex items-center justify-center text-xs font-bold text-slate-200">
          U
        </div>
      </div>
    </header>
  );
}
