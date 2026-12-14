"use client";

import { useState } from "react";
import Sidebar from "./Sidebar";
import { demoMode } from "@/lib/api";
import Header from "./Header";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full bg-[#FAF8F5] text-[#2D2A26] antialiased selection:bg-[#F0E6D2] selection:text-[#8B5A2B]">
      {/* Sidebar Navigation */}
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />

      {/* Main Panel */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header Navigation */}
        <Header onMenuClick={() => setSidebarOpen(true)} />

        {/* Dynamic Page Content */}
        <main className="flex-1 overflow-y-auto bg-[#FAF7F2] p-4 sm:p-7 xl:p-10">
          <div className="mx-auto max-w-7xl">
            {demoMode && <aside className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Demo catalogue · Sample data only. Ingestion and report generation are disabled.</aside>}
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
