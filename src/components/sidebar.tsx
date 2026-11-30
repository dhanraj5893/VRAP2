"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Buildings,
  ClipboardText,
  ChartBar,
  SquaresFour,
  ListChecks,
  FlagBanner,
  Graph,
  Scales,
  ShieldCheck,
  SignOut,
} from "@phosphor-icons/react";
import { cn, ROLE_LABELS } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Dashboard", icon: SquaresFour, roles: ["admin", "reviewer", "approver", "vendor", "auditor"] },
  { href: "/vendors", label: "Vendors", icon: Buildings, roles: ["admin", "reviewer", "approver", "vendor", "auditor"] },
  { href: "/assessments", label: "Assessments", icon: ClipboardText, roles: ["admin", "reviewer", "approver", "vendor", "auditor"] },
  { href: "/services", label: "Services", icon: Graph, roles: ["admin", "reviewer", "approver", "auditor"] },
  { href: "/actions", label: "Actions", icon: ListChecks, roles: ["admin", "reviewer", "approver", "vendor", "auditor"] },
  { href: "/exceptions", label: "Exceptions", icon: Scales, roles: ["admin", "reviewer", "approver", "auditor"] },
  { href: "/reports", label: "Reports", icon: ChartBar, roles: ["admin", "reviewer", "approver", "auditor"] },
  { href: "/roadmap", label: "Status", icon: FlagBanner, roles: ["admin", "reviewer", "approver", "vendor", "auditor"] },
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
  const items = NAV.filter((n) => n.roles.includes(user.role));

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const initials = user.name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("");

  return (
    <>
      {/* Floating Top Bar (B7) */}
      <header className="no-print fixed left-1/2 top-4 z-50 w-fit max-w-[calc(100vw-24px)] -translate-x-1/2">
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-2 rounded-2xl border border-white/10 bg-[#181818]/85 p-2 backdrop-blur-xl"
        >
          {/* Brand */}
          <Link
            href="/"
            className="flex items-center gap-2 rounded-lg px-2 py-1.5 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#272727] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-teal-400/15 text-teal-300">
              <ShieldCheck size={16} weight="duotone" />
            </span>
            <span className="title-4 font-semibold text-zinc-100">VRAP</span>
          </Link>

          <span className="hidden h-5 w-px bg-white/10 lg:block" aria-hidden="true" />

          {/* Desktop Links */}
          <ul className="hidden items-center gap-1 lg:flex">
            {items.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              const Icon = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "title-5 flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400",
                      active
                        ? "bg-[#272727] text-teal-300"
                        : "text-zinc-400 hover:bg-[#1f1f1f] hover:text-zinc-100",
                    )}
                  >
                    <Icon size={15} weight={active ? "fill" : "regular"} />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <span className="hidden h-5 w-px bg-white/10 lg:block" aria-hidden="true" />

          {/* User & Sign out */}
          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 rounded-lg bg-[#1f1f1f] px-2.5 py-1 sm:flex">
              <span className="caption-3 flex h-6 w-6 items-center justify-center rounded-full bg-[#313131] text-zinc-100">
                {initials}
              </span>
              <div className="leading-none">
                <div className="caption-4 text-zinc-100">{user.name}</div>
                <div className="caption-5 text-[10px] uppercase tracking-wider text-teal-400">
                  {ROLE_LABELS[user.role] ?? user.role}
                </div>
              </div>
            </div>

            <form action={logoutAction}>
              <button
                type="submit"
                title="Sign out"
                aria-label="Sign out"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#272727] hover:text-zinc-100 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400"
              >
                <SignOut size={16} weight="regular" />
              </button>
            </form>

            {/* Animated Mobile Menu Toggle (B7) */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
              className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-[#1f1f1f] text-zinc-200 transition-colors duration-300 hover:bg-[#272727] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 lg:hidden"
            >
              <span className="sr-only">{mobileOpen ? "Close menu" : "Open menu"}</span>
              <span
                className={cn(
                  "absolute h-0.5 w-4 rounded-full bg-current transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                  mobileOpen ? "translate-y-0 rotate-45" : "-translate-y-1.5 rotate-0",
                )}
              />
              <span
                className={cn(
                  "absolute h-0.5 w-4 rounded-full bg-current transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                  mobileOpen ? "opacity-0" : "opacity-100",
                )}
              />
              <span
                className={cn(
                  "absolute h-0.5 w-4 rounded-full bg-current transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                  mobileOpen ? "translate-y-0 -rotate-45" : "translate-y-1.5 rotate-0",
                )}
              />
            </button>
          </div>
        </nav>
      </header>

      {/* Full-Height Mobile Menu Panel (B7) */}
      <div
        aria-hidden={!mobileOpen}
        className={cn(
          "no-print fixed inset-0 z-40 flex flex-col bg-[#000000]/95 px-6 pb-8 pt-24 backdrop-blur-2xl transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] lg:hidden",
          mobileOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-white/10 bg-[#181818] p-4">
          <span className="body-4 flex h-10 w-10 items-center justify-center rounded-full bg-[#272727] text-zinc-100">
            {initials}
          </span>
          <div>
            <div className="body-4 text-zinc-100">{user.name}</div>
            <div className="caption-4 uppercase tracking-wider text-teal-400">
              {ROLE_LABELS[user.role] ?? user.role}
            </div>
          </div>
        </div>

        <ul className="flex-1 space-y-2 overflow-y-auto">
          {items.map((item, idx) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            const Icon = item.icon;
            const delay = Math.min(idx * 60, 360);
            return (
              <li
                key={item.href}
                style={{ transitionDelay: mobileOpen ? `${delay}ms` : "0ms" }}
                className={cn(
                  "transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                  mobileOpen ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0",
                )}
              >
                <Link
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "title-2 flex items-center gap-3 rounded-xl px-4 py-3 transition-colors duration-300",
                    active
                      ? "border border-teal-400/30 bg-[#181818] text-teal-300"
                      : "text-zinc-300 hover:bg-[#181818] hover:text-zinc-100",
                  )}
                >
                  <Icon size={20} weight={active ? "fill" : "regular"} />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
