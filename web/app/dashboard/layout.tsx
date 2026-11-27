"use client";

import { Sidebar } from "@/components/sidebar";
import { CommandPalette } from "@/components/command-palette";
import { useAppStore } from "@/lib/store";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const sidebarCollapsed = useAppStore((s) => s.sidebarCollapsed);

  return (
    <div data-sidebar-collapsed={sidebarCollapsed} className="dashboard-shell flex min-h-screen" style={{ backgroundColor: '#09090b' }}>
      <Sidebar />
      <CommandPalette />
      <main className="dashboard-main min-w-0 flex-1">
        {children}
      </main>
    </div>
  );
}
