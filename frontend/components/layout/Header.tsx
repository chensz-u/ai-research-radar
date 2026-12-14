"use client";

import { usePathname } from "next/navigation";
import { Menu, Search, Bell } from "lucide-react";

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
    if (pathname.startsWith("/ingestion")) return "Source ingestion";
    if (pathname.startsWith("/items")) return "Research Detail";
    return "AI Research Radar";
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-[#EAE3DB] bg-[#FAF8F5]/80 px-6 backdrop-blur-md">
      {/* Left side: Menu toggle & Page Title */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="rounded-lg p-1.5 text-[#6C6359] hover:bg-[#F5EFEB] hover:text-[#2D2A26] lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-6 w-6" />
        </button>
        <div>
          <h2 className="text-lg font-bold text-[#2D2A26] tracking-tight">{getPageTitle()}</h2>
        </div>
      </div>

      {/* Right side: Clean, minimalist action buttons */}
      <div className="flex items-center gap-4">
        {/* Action icons */}
        <div className="flex items-center gap-1.5">
          <button className="rounded-xl p-2 text-[#6C6359] hover:bg-[#F5EFEB] hover:text-[#2D2A26] transition-colors">
            <Search className="h-4.5 w-4.5" />
          </button>
          <button className="relative rounded-xl p-2 text-[#6C6359] hover:bg-[#F5EFEB] hover:text-[#2D2A26] transition-colors">
            <Bell className="h-4.5 w-4.5" />
            <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-[#A75D34] ring-2 ring-[#FAF8F5]" />
          </button>
        </div>

        {/* User avatar mockup */}
        <div className="h-8 w-8 rounded-xl border border-[#EAE3DB] bg-[#F5EFEB] flex items-center justify-center text-xs font-bold text-[#2D2A26]">
          U
        </div>
      </div>
    </header>
  );
}
