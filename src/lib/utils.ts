import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function fmtDate(d: Date | string | null | undefined): string {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function daysFromNow(d: Date | string | null | undefined): number | null {
  if (!d) return null;
  const date = typeof d === "string" ? new Date(d) : d;
  return Math.ceil((date.getTime() - Date.now()) / 86400000);
}

/** Evidence freshness: a verified/submitted item past its valid-until date is stale. */
export function effectiveEvidenceStatus(
  status: string,
  validUntil: Date | string | null | undefined,
): string {
  if (status === "missing") return "missing";
  if (validUntil) {
    const v = typeof validUntil === "string" ? new Date(validUntil) : validUntil;
    if (v.getTime() < Date.now()) return "stale";
  }
  return status;
}

export const EVIDENCE_META: Record<string, { label: string; cls: string; dot: string }> = {
  verified: {
    label: "Verified",
    cls: "border-emerald-500/20 bg-emerald-500/[0.06] text-emerald-300/90",
    dot: "bg-emerald-400/80",
  },
  submitted: {
    label: "Submitted",
    cls: "border-slate-400/20 bg-slate-400/[0.07] text-slate-300",
    dot: "bg-slate-400",
  },
  stale: {
    label: "Expired / stale",
    cls: "border-amber-500/20 bg-amber-500/[0.06] text-amber-300/90",
    dot: "bg-amber-400/80",
  },
  clarification_requested: {
    label: "Clarification",
    cls: "border-indigo-400/20 bg-indigo-400/[0.06] text-indigo-300/90",
    dot: "bg-indigo-400/80",
  },
  rejected: {
    label: "Rejected",
    cls: "border-rose-500/20 bg-rose-500/[0.06] text-rose-300/90",
    dot: "bg-rose-400/80",
  },
  missing: {
    label: "Missing",
    cls: "border-white/10 bg-white/[0.04] text-zinc-400",
    dot: "bg-zinc-500",
  },
};

export const ASSESSMENT_STATUS_META: Record<string, { label: string; cls: string }> = {
  draft: { label: "Draft", cls: "border-white/10 bg-white/[0.04] text-zinc-400" },
  issued: { label: "Issued", cls: "border-slate-400/20 bg-slate-400/[0.07] text-slate-300" },
  query_raised: { label: "Query raised", cls: "border-violet-400/30 bg-violet-400/10 text-violet-300" },
  in_review: { label: "In review", cls: "border-indigo-400/20 bg-indigo-400/[0.06] text-indigo-300/90" },
  decision_pending: {
    label: "Decision pending",
    cls: "border-amber-500/20 bg-amber-500/[0.06] text-amber-300/90",
  },
  approved: {
    label: "Approved",
    cls: "border-emerald-500/20 bg-emerald-500/[0.06] text-emerald-300/90",
  },
  conditionally_approved: {
    label: "Conditionally approved",
    cls: "border-emerald-500/20 bg-emerald-500/[0.05] text-emerald-200/85",
  },
  on_hold: { label: "On hold", cls: "border-rose-500/20 bg-rose-500/[0.06] text-rose-300/90" },
  expired: { label: "Expired", cls: "border-white/10 bg-white/[0.04] text-zinc-500" },
};

export const VENDOR_STATUS_META: Record<string, { label: string; cls: string }> = {
  intake: { label: "Intake", cls: "border-white/10 bg-white/[0.04] text-zinc-400" },
  assessment: { label: "Assessment", cls: "border-slate-400/20 bg-slate-400/[0.07] text-slate-300" },
  review: { label: "Review", cls: "border-indigo-400/20 bg-indigo-400/[0.06] text-indigo-300/90" },
  monitoring: {
    label: "Monitoring",
    cls: "border-emerald-500/20 bg-emerald-500/[0.06] text-emerald-300/90",
  },
  reassessment_due: {
    label: "Reassessment due",
    cls: "border-amber-500/20 bg-amber-500/[0.06] text-amber-300/90",
  },
  offboarded: {
    label: "Offboarded",
    cls: "border-white/10 bg-white/[0.04] text-zinc-500",
  },
};

export const SEVERITY_META: Record<string, string> = {
  critical: "border-rose-500/20 bg-rose-500/[0.06] text-rose-300/90",
  high: "border-orange-500/20 bg-orange-500/[0.06] text-orange-300/90",
  medium: "border-amber-500/20 bg-amber-500/[0.06] text-amber-300/85",
  low: "border-slate-400/20 bg-slate-400/[0.07] text-slate-300",
};

export const ROLE_LABELS: Record<string, string> = {
  admin: "Administrator",
  reviewer: "Reviewer",
  approver: "Approver",
  vendor: "Vendor representative",
  auditor: "Auditor (read-only)",
};

/** Minimal CSV builder for report exports (quotes + escapes every cell). */
export function toCsv(headers: string[], rows: (string | number | null | undefined)[][]): string {
  const esc = (v: string | number | null | undefined) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.map(esc).join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");
}
