"use client";

import { CheckSquare, ClipboardList, Menu, Plus, Settings, UserCircle, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BrandMark } from "@/components/brand/brand-mark";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import type { Role } from "@/core/rbac/roles";
import { GlobalSearch } from "./global-search";
import { canSeeNavItem } from "./nav-access";
import { EXTENDED_NAV, PRIMARY_NAV } from "./nav-config";
import { UserMenu, type SessionUser } from "./user-menu";

type Props = { user: SessionUser; role: Role; onMenuClick: () => void };

const QUICK_LINKS = [
  { label: "Leads", href: "/dashboard/leads", icon: UserCircle, resource: "leads" },
  { label: "Customers", href: "/dashboard/customers", icon: Users, resource: "customers" },
  { label: "Projects", href: "/dashboard/projects", icon: ClipboardList, resource: "projects" },
  { label: "Tasks", href: "/dashboard/tasks", icon: CheckSquare, resource: "tasks" },
];

/** Clean Zoho-style white topbar: mobile menu, active module title, quick-jump "+", settings, and user menu. */
export function Topbar({ user, role, onMenuClick }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const allItems = [...PRIMARY_NAV, ...EXTENDED_NAV.flatMap((g) => g.items)];
  const current = allItems.find((i) => (i.exact ? pathname === i.href : pathname.startsWith(i.href)));
  const canSettings = role === "admin";

  return (
    <header className="sticky top-0 z-20 flex h-[52px] shrink-0 select-none items-center justify-between border-b border-slate-200 bg-white px-3 sm:px-5">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          id="mobile-menu-toggle"
          type="button"
          onClick={onMenuClick}
          title="Open Menu"
          aria-label="Open Menu"
          className="shrink-0 cursor-pointer rounded-md p-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <Link href="/dashboard" className="flex items-center lg:hidden">
          <BrandMark />
        </Link>
        <span className="hidden truncate text-[15px] font-semibold tracking-tight text-slate-800 lg:inline">
          {current?.label ?? "Dashboard"}
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <GlobalSearch role={role} />
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Quick navigation"
            title="Quick jump"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            <Plus className="h-4 w-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            {QUICK_LINKS.filter((item) => canSeeNavItem({ label: item.label, href: item.href, icon: item.icon, resource: item.resource, ready: true }, role)).map((item) => (
              <DropdownMenuItem key={item.href} onClick={() => router.push(item.href)} className="gap-2 text-[12px]">
                <item.icon className="h-3.5 w-3.5 text-slate-500" />
                <span>{item.label}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {canSettings && (
          <Link
            href="/dashboard/settings"
            title="Settings"
            aria-label="Settings"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <Settings className="h-4 w-4" />
          </Link>
        )}

        <UserMenu user={user} />
      </div>
    </header>
  );
}
