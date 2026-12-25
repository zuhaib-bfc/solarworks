"use client";

import { PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BrandMark } from "@/components/brand/brand-mark";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import type { Role } from "@/core/rbac/roles";
import { cn } from "@/lib/utils";
import { MoreMenu } from "./more-menu";
import { canSeeNavItem, isNavActive } from "./nav-access";
import { NAV_SECTIONS, PRIMARY_NAV } from "./nav-config";
import { RailItem } from "./rail-item";

type Props = {
  role: Role;
  isOpen: boolean;
  onClose: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
};

function SidebarNav({ role, collapsed, onNavigate }: { role: Role; collapsed: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const primary = PRIMARY_NAV.filter((i) => canSeeNavItem(i, role) && (!q || i.label.toLowerCase().includes(q)));

  if (collapsed) {
    return (
      <nav className="scrollbar-none flex w-full flex-1 flex-col items-center gap-1 overflow-y-auto overflow-x-hidden px-1.5 py-2">
        {primary.map((item) => (
          <RailItem key={item.href} item={item} collapsed active={isNavActive(pathname, item)} onClick={onNavigate} />
        ))}
        <div className="mt-auto flex w-full justify-center border-t border-white/10 pb-1 pt-2">
          <MoreMenu role={role} onNavigate={onNavigate} />
        </div>
      </nav>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="px-3 pb-2 pt-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search menu..."
            className="h-8 w-full rounded-md border border-white/10 bg-white/[0.06] pl-8 pr-2.5 text-[12px] text-white placeholder:text-slate-400 focus:border-white/25 focus:bg-white/10 focus:outline-none"
          />
        </div>
      </div>

      <nav className="scrollbar-none flex-1 space-y-3.5 overflow-y-auto px-2.5 pb-4 pt-1">
        {NAV_SECTIONS.map((group, idx) => {
          const items = group.items.filter((i) => canSeeNavItem(i, role) && (!q || i.label.toLowerCase().includes(q)));
          if (items.length === 0) return null;
          return (
            <div key={group.category ?? idx} className="space-y-0.5">
              {group.category && (
                <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400/80">
                  {group.category}
                </p>
              )}
              {items.map((item) => (
                <RailItem key={item.href} item={item} active={isNavActive(pathname, item)} onClick={onNavigate} />
              ))}
            </div>
          );
        })}
      </nav>
    </div>
  );
}

/** Desktop: collapsible dark navy sidebar. Mobile: full-width dark navy drawer. */
export function Sidebar({ role, isOpen, onClose, collapsed, onToggleCollapse }: Props) {
  return (
    <>
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-30 hidden select-none flex-col border-r border-slate-800/80 bg-[#18243c] text-slate-100 transition-all duration-200 ease-out lg:flex",
          collapsed ? "w-[68px]" : "w-[224px]",
        )}
      >
        <div className={cn("flex h-[52px] shrink-0 items-center border-b border-white/10", collapsed ? "justify-center px-2" : "justify-between px-3")}>
          <Link href="/dashboard" className="flex min-w-0 items-center">
            <BrandMark onDark symbolOnly={collapsed} />
          </Link>
          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Expand sidebar"
            aria-label="Expand sidebar"
            className="mx-auto mt-2 flex h-7 w-10 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
          >
            <PanelLeftOpen className="h-4 w-4" />
          </button>
        )}

        <SidebarNav role={role} collapsed={collapsed} />
      </aside>

      <Sheet open={isOpen} onOpenChange={onClose}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="flex w-[250px] max-w-[250px] select-none flex-col border-r border-slate-800 bg-[#18243c] p-0 text-slate-100"
        >
          <div className="flex h-[52px] w-full shrink-0 items-center border-b border-white/10 px-3.5">
            <Link href="/dashboard" onClick={onClose} className="flex items-center">
              <BrandMark onDark />
            </Link>
          </div>
          <SidebarNav role={role} collapsed={false} onNavigate={onClose} />
        </SheetContent>
      </Sheet>
    </>
  );
}
