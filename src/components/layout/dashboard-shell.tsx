"use client";

import { useState } from "react";
import type { Role } from "@/core/rbac/roles";
import { cn } from "@/lib/utils";
import { Sidebar } from "./sidebar";
import { Topbar } from "./topbar";
import type { SessionUser } from "./user-menu";

type Props = { user: SessionUser; role: Role; children: React.ReactNode };

/** Full-height collapsible sidebar + sticky white topbar + content canvas. */
export function DashboardShell({ user, role, children }: Props) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex h-dvh overflow-hidden bg-[#f8fafc] dark:bg-slate-950">
      <Sidebar
        role={role}
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
      />
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col overflow-hidden transition-[padding] duration-200 ease-out",
          collapsed ? "lg:pl-[68px]" : "lg:pl-[224px]",
        )}
      >
        <Topbar user={user} role={role} onMenuClick={() => setDrawerOpen(true)} />
        <main className="flex min-h-0 flex-1 flex-col overflow-y-auto p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
