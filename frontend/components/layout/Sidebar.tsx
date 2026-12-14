"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  RefreshCw,
  BookOpen, 
  Github, 
  Cpu, 
  FileText,
  TrendingUp,
  ChevronRight
} from "lucide-react";

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}

export default function Sidebar({ isOpen, setIsOpen }: SidebarProps) {
  const pathname = usePathname();

  const navigation = [
    { name: "Dashboard", href: "/", icon: LayoutDashboard },
    { name: "Papers", href: "/papers", icon: BookOpen },
    { name: "Projects", href: "/projects", icon: Github },
    { name: "Models", href: "/models", icon: Cpu },
    { name: "Ingestion", href: "/ingestion", icon: RefreshCw },
    { name: "Reports", href: "/reports", icon: FileText },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-[#2D2A26]/40 backdrop-blur-sm lg:hidden transition-opacity duration-300"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 flex w-72 flex-col border-r border-[#EAE3DB] bg-[#FAF8F5] transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 items-center gap-3 px-6 border-b border-[#EAE3DB]">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#A75D34]">
            <TrendingUp className="h-5 w-5 text-[#FAF8F5]" />
          </div>
          <div>
            <h1 className="text-md font-bold tracking-tight text-[#2D2A26]">AI Research Radar</h1>
            <p className="text-[10px] text-[#8C8375] font-semibold tracking-wide uppercase">Insight Observatory</p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 px-4 py-6 overflow-y-auto">
          {navigation.map((item) => {
            const isActive = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className={`group flex items-center justify-between rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? "bg-[#F5EFEB] text-[#A75D34] font-bold"
                    : "text-[#6C6359] hover:bg-[#FAF7F2] hover:text-[#2D2A26]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <item.icon className={`h-5 w-5 transition-transform duration-200 group-hover:scale-105 ${
                    isActive ? "text-[#A75D34]" : "text-[#8C8375] group-hover:text-[#2D2A26]"
                  }`} />
                  <span>{item.name}</span>
                </div>
                {isActive && (
                  <ChevronRight className="h-4 w-4 text-[#A75D34]/70" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Footer Info */}
        <div className="p-4 border-t border-[#EAE3DB] bg-[#FAF7F2]">
          <div className="flex items-center gap-2 px-2 py-1">
            <div className="h-1.5 w-1.5 rounded-full bg-[#A75D34]" />
            <span className="text-xs text-[#6C6359] font-medium">Research Radar · V2</span>
          </div>
          <p className="mt-0.5 px-2 text-[10px] text-[#8C8375]">All reporting periods use UTC</p>
        </div>
      </aside>
    </>
  );
}
