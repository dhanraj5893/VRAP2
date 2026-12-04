"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  ClipboardCheck,
  FileBarChart,
  LayoutDashboard,
  ListChecks,
  Network,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  Lock,
  AlertCircle,
  LogOut,
  BarChart3,
  Info,
  Menu,
  X,
  ChevronDown,
} from "lucide-react";
import { cn, ROLE_LABELS } from "@/lib/utils";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  roles: string[];
};

const PRIMARY_NAV: NavItem[] = [
  { href: "/", label: "Overview", icon: LayoutDashboard, roles: ["admin", "reviewer", "approver", "vendor", "auditor"] },
  { href: "/vendors", label: "Vendors", icon: Building2, roles: ["admin", "reviewer", "approver", "vendor", "auditor"] },
  { href: "/assessments", label: "Assessments", icon: ClipboardCheck, roles: ["admin", "reviewer", "approver", "vendor", "auditor"] },
  { href: "/reports", label: "Reports", icon: FileBarChart, roles: ["admin", "reviewer", "approver", "auditor"] },
];

const GOVERNANCE_NAV: NavItem[] = [
  { href: "/services", label: "Business services", icon: Network, roles: ["admin", "reviewer", "approver", "auditor"] },
  { href: "/actions", label: "Findings & actions", icon: ListChecks, roles: ["admin", "reviewer", "approver", "vendor"] },
  { href: "/exceptions", label: "Exceptions", icon: Scale, roles: ["admin", "reviewer", "approver"] },
  { href: "/compliance", label: "Regulatory coverage", icon: BarChart3, roles: ["admin", "reviewer", "approver", "auditor"] },
  { href: "/monitoring", label: "Incidents & triggers", icon: AlertCircle, roles: ["admin", "reviewer", "auditor"] },
];

const SYSTEM_NAV: NavItem[] = [
  { href: "/access", label: "Access control", icon: Lock, roles: ["admin"] },
  { href: "/settings", label: "Scoring model", icon: SlidersHorizontal, roles: ["admin"] },
  { href: "/evaluation", label: "Walkthrough", icon: Users, roles: ["admin", "reviewer", "approver", "vendor", "auditor"] },
  { href: "/about", label: "About & help", icon: Info, roles: ["admin", "reviewer", "approver", "vendor", "auditor"] },
];

export function Sidebar({
  user,
  logoutAction,
}: {
  user: { name: string; email: string; role: string };
  logoutAction: () => Promise<void>;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<"gov" | "sys" | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  const primary = PRIMARY_NAV.filter((n) => n.roles.includes(user.role));
  const governance = GOVERNANCE_NAV.filter((n) => n.roles.includes(user.role));
  const system = SYSTEM_NAV.filter((n) => n.roles.includes(user.role));
  const allMobileItems = [...primary, ...governance, ...system];

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const govActive = governance.some((n) => isActive(n.href));
  const sysActive = system.some((n) => isActive(n.href));

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  return (
    <>
      <div className="sticky top-0 z-40 px-4 pt-3 sm:px-6 lg:px-8 no-print" ref={navRef}>
        <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#181818]/85 px-4 py-2.5 backdrop-blur-xl">
          {/* Brand */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-zinc-100">
              <ShieldCheck className="h-4 w-4" strokeWidth={2} />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-[15px] font-semibold tracking-tight text-zinc-100">VRAP</span>
              <span className="hidden text-[11px] text-zinc-500 sm:inline">Risk Portal</span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 lg:flex">
            {primary.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpenMenu(null)}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    active ? "bg-white/10 text-zinc-100" : "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200",
                  )}
                >
                  <item.icon className="h-3.5 w-3.5" strokeWidth={1.8} />
                  {item.label}
                </Link>
              );
            })}

            {governance.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu((m) => (m === "gov" ? null : "gov"))}
                  className={cn(
                    "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    govActive || openMenu === "gov"
                      ? "bg-white/10 text-zinc-100"
                      : "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200",
                  )}
                >
                  Governance
                  <ChevronDown className={cn("h-3.5 w-3.5 transition-transform duration-300", openMenu === "gov" && "rotate-180")} />
                </button>
                {openMenu === "gov" && (
                  <div className="absolute left-0 top-full mt-2 w-60 rounded-xl border border-white/10 bg-[#181818] p-1.5 shadow-2xl">
                    {governance.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpenMenu(null)}
                        className={cn(
                          "flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors duration-200",
                          isActive(item.href) ? "bg-white/10 text-zinc-100" : "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200",
                        )}
                      >
                        <item.icon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {system.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setOpenMenu((m) => (m === "sys" ? null : "sys"))}
                  className={cn(
                    "flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    sysActive || openMenu === "sys"
                      ? "bg-white/10 text-zinc-100"
                      : "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200",
                  )}
                >
                  Workspace
                  <ChevronDown className={cn("h-3.5 w-3.5 transition-transform duration-300", openMenu === "sys" && "rotate-180")} />
                </button>
                {openMenu === "sys" && (
                  <div className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-white/10 bg-[#181818] p-1.5 shadow-2xl">
                    {system.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setOpenMenu(null)}
                        className={cn(
                          "flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors duration-200",
                          isActive(item.href) ? "bg-white/10 text-zinc-100" : "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200",
                        )}
                      >
                        <item.icon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </nav>

          {/* User + Mobile toggle */}
          <div className="flex items-center gap-2.5">
            <div className="hidden items-center gap-2.5 rounded-xl border border-white/8 bg-[#1f1f1f] py-1 pl-2 pr-1.5 sm:flex">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-white/10 text-[10px] font-semibold text-zinc-200">
                {user.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
              </div>
              <div className="leading-tight">
                <div className="text-[12px] font-medium text-zinc-200">{user.name}</div>
                <div className="text-[10px] text-zinc-500">{ROLE_LABELS[user.role] ?? user.role}</div>
              </div>
              <form action={logoutAction}>
                <button
                  title="Sign out"
                  className="ml-1 rounded-lg p-1.5 text-zinc-500 transition-colors duration-300 hover:bg-white/8 hover:text-zinc-200"
                >
                  <LogOut className="h-3.5 w-3.5" strokeWidth={1.8} />
                </button>
              </form>
            </div>

            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
              className="rounded-lg border border-white/10 bg-[#1f1f1f] p-2 text-zinc-300 transition-colors duration-300 hover:bg-[#272727] lg:hidden"
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </header>
      </div>

      {/* Full-height mobile menu */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#181818]/95 backdrop-blur-xl lg:hidden no-print">
          <div className="flex items-center justify-between border-b border-white/8 px-6 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-zinc-100">
                <ShieldCheck className="h-4 w-4" strokeWidth={2} />
              </div>
              <span className="font-display text-[15px] font-semibold text-zinc-100">VRAP</span>
            </div>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="rounded-lg border border-white/10 bg-[#1f1f1f] p-2 text-zinc-300"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <nav className="flex-1 space-y-1 overflow-y-auto px-6 py-6">
            {allMobileItems.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-4 py-3 text-[15px] font-medium transition-colors duration-300",
                    active ? "bg-white/10 text-zinc-100" : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-200",
                  )}
                >
                  <item.icon className="h-4.5 w-4.5 shrink-0" strokeWidth={1.8} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center justify-between border-t border-white/8 px-6 py-4">
            <div>
              <div className="text-[13px] font-medium text-zinc-200">{user.name}</div>
              <div className="text-[11px] text-zinc-500">{ROLE_LABELS[user.role] ?? user.role}</div>
            </div>
            <form action={logoutAction}>
              <button className="btn btn-ghost text-[12px]">
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
