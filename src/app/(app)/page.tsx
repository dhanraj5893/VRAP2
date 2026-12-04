import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  CalendarClock,
  AlertTriangle,
  Flame,
  ClipboardCheck,
  Scale,
  Inbox,
  FileBarChart,
  SlidersHorizontal,
  Lock,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { listVendorSummaries, listEvidenceWithVendors } from "@/lib/data";
import { db } from "@/db";
import { actions, assessments, auditEvents, vendors } from "@/db/schema";
import { desc, eq, inArray } from "drizzle-orm";
import { Card, SectionTitle, TierBadge, VendorStatusPill, EmptyState, EvidencePill } from "@/components/ui";
import { TierDistributionChart, EvidenceDonut } from "@/components/charts";
import { TIER_META } from "@/lib/scoring";
import { cn, daysFromNow, effectiveEvidenceStatus, fmtDate, ROLE_LABELS } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await requireUser();

  if (user.role === "vendor") {
    if (user.vendorId) redirect(`/vendors/${user.vendorId}`);
    redirect("/vendors");
  }

  const summaries = await listVendorSummaries();
  const openAssessments = await db.select().from(assessments).where(eq(assessments.status, "in_review"));
  const decisionPending = await db.select().from(assessments).where(eq(assessments.status, "decision_pending"));
  const issued = await db.select().from(assessments).where(eq(assessments.status, "issued"));
  const allActions = await db.select().from(actions);
  const evidenceRows = await listEvidenceWithVendors();
  const recent = await db.select().from(auditEvents).orderBy(desc(auditEvents.createdAt)).limit(7);

  const queueIds = [...decisionPending, ...openAssessments].map((a) => a.vendorId);
  const queueVendors = queueIds.length
    ? await db.select({ id: vendors.id, name: vendors.name }).from(vendors).where(inArray(vendors.id, queueIds))
    : [];
  const vendorName = new Map(queueVendors.map((v) => [v.id, v.name]));

  const openActions = allActions.filter((a) => a.status !== "done");
  const overdueActions = openActions.filter((a) => a.dueAt && daysFromNow(a.dueAt)! < 0);
  const attentionEvidence = evidenceRows.filter(({ ev }) => {
    const st = effectiveEvidenceStatus(ev.status, ev.validUntil);
    return st === "stale" || st === "missing" || st === "rejected";
  });
  const reassessmentsDue = summaries.filter(
    (s) => s.vendor.nextReassessmentAt && daysFromNow(s.vendor.nextReassessmentAt)! <= 45,
  );

  const tierCounts: Record<string, number> = { Low: 0, Moderate: 0, High: 0, Critical: 0 };
  for (const s of summaries) tierCounts[TIER_META[s.inherent.tier].label] += 1;
  const tierData = (Object.keys(TIER_META) as (keyof typeof TIER_META)[]).map((t) => ({
    name: TIER_META[t].label,
    value: tierCounts[TIER_META[t].label],
    fill: TIER_META[t].hex,
  }));

  const evCounts: Record<string, number> = { verified: 0, submitted: 0, stale: 0, clarification_requested: 0, rejected: 0, missing: 0 };
  for (const { ev } of evidenceRows) {
    const st = effectiveEvidenceStatus(ev.status, ev.validUntil);
    evCounts[st] = (evCounts[st] ?? 0) + 1;
  }
  const evData = [
    { name: "Verified", value: evCounts.verified, fill: "#10b981" },
    { name: "Submitted", value: evCounts.submitted, fill: "#3b82f6" },
    { name: "Expired / stale", value: evCounts.stale, fill: "#f59e0b" },
    { name: "Clarification", value: evCounts.clarification_requested, fill: "#6366f1" },
    { name: "Rejected", value: evCounts.rejected, fill: "#ef4444" },
  ].filter((d) => d.value > 0);

  const priority = [...summaries].sort((a, b) => b.inherent.score - a.inherent.score).slice(0, 6);
  const resilienceAtRisk = summaries.filter((s) => s.resilience.status === "at_risk");
  const complianceAverage = (() => {
    const scored = summaries.filter((s) => s.complianceCoverage != null);
    if (scored.length === 0) return null;
    return Math.round(scored.reduce((acc, s) => acc + (s.complianceCoverage ?? 0), 0) / scored.length);
  })();

  const focusCards = buildFocusCards(user.role, {
    decisionPending: decisionPending.length,
    inReview: openAssessments.length,
    attentionEvidence: attentionEvidence.length,
    overdueActions: overdueActions.length,
    resilienceAtRisk: resilienceAtRisk.length,
    reassessmentsDue: reassessmentsDue.length,
  });

  const firstName = user.name.split(" ")[0];
  const highCriticalCount = summaries.filter((s) => s.inherent.tier === "high" || s.inherent.tier === "critical").length;

  const metrics = [
    { label: "Active vendors", value: summaries.length, sub: `${summaries.filter((s) => s.vendor.status === "monitoring").length} monitoring`, tone: "text-zinc-100" },
    { label: "High / critical", value: highCriticalCount, sub: "inherent tier", tone: summaries.some((s) => s.inherent.tier === "critical") ? "text-rose-300/90" : "text-amber-300/90" },
    { label: "Open assessments", value: openAssessments.length + issued.length + decisionPending.length, sub: `${decisionPending.length} pending`, tone: "text-zinc-100" },
    { label: "Evidence attention", value: attentionEvidence.length, sub: "stale or missing", tone: attentionEvidence.length ? "text-amber-300/90" : "text-emerald-300/90" },
    { label: "Open actions", value: openActions.length, sub: `${overdueActions.length} overdue`, tone: overdueActions.length ? "text-rose-300/90" : "text-zinc-100" },
    { label: "Compliance", value: complianceAverage != null ? `${complianceAverage}%` : "—", sub: "avg coverage", tone: complianceAverage != null && complianceAverage < 60 ? "text-amber-300/90" : "text-emerald-300/90" },
    { label: "Reassess ≤ 45d", value: reassessmentsDue.length, sub: "scheduled", tone: reassessmentsDue.length ? "text-amber-300/90" : "text-zinc-100" },
  ];

  return (
    <div className="space-y-6">
      {/* ================= EDITORIAL HEADER ================= */}
      <header className="flex flex-wrap items-end justify-between gap-5 border-b border-white/8 pb-6 pt-2">
        <div className="max-w-[680px]">
          <div className="text-[12.5px] font-medium uppercase tracking-[0.18em] text-zinc-500">
            Portfolio command center · {fmtDate(new Date())}
          </div>
          <h1 className="font-display mt-2 bg-gradient-to-r from-white via-blue-100 to-blue-300 bg-clip-text text-3xl font-semibold leading-[1.1] tracking-tight text-transparent sm:text-4xl">
            Welcome back, {firstName}.
          </h1>
          <p className="mt-2 max-w-[680px] text-[15px] leading-relaxed text-zinc-400">
            Signed in as <span className="font-medium text-zinc-200">{ROLE_LABELS[user.role] ?? user.role}</span> —
            workspace views and actions are scoped to your permissions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user.role === "admin" && (
            <>
              <Link href="/access" className="btn btn-ghost"><Lock className="h-3.5 w-3.5" />Access</Link>
              <Link href="/settings" className="btn btn-ghost"><SlidersHorizontal className="h-3.5 w-3.5" />Scoring</Link>
            </>
          )}
          {(user.role === "admin" || user.role === "reviewer") && (
            <Link href="/vendors/new" className="btn btn-primary">New vendor intake<ArrowRight className="h-3.5 w-3.5" /></Link>
          )}
          {user.role === "approver" && (
            <Link href="/assessments" className="btn btn-primary"><Inbox className="h-3.5 w-3.5" />Decision inbox ({decisionPending.length})</Link>
          )}
          {user.role === "auditor" && (
            <Link href="/reports/generated" className="btn btn-primary"><FileBarChart className="h-3.5 w-3.5" />Audit reports</Link>
          )}
        </div>
      </header>

      {/* ================= UNIFIED METRIC RIBBON ================= */}
      <section className="glass-surface overflow-hidden rounded-2xl">
        <div className="grid grid-cols-2 divide-y divide-white/[0.06] sm:grid-cols-4 xl:grid-cols-7 xl:divide-y-0 xl:divide-x">
          {metrics.map((m) => (
            <div key={m.label} className="px-4 py-4">
              <div className="text-[12px] font-medium uppercase tracking-wider text-zinc-500">{m.label}</div>
              <div className={cn("mt-1.5 font-mono text-2xl font-semibold tabular-nums leading-none", m.tone)}>{m.value}</div>
              <div className="mt-1 text-[12.5px] text-zinc-500">{m.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ================= ROLE FOCUS STRIP ================= */}
      <section className="grid gap-3 md:grid-cols-3">
        {focusCards.map((f) => (
          <Link
            key={f.title}
            href={f.href}
            className="card card-hover group flex items-center gap-3.5 px-4 py-3.5"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-zinc-200">
              <f.icon className="h-4 w-4" strokeWidth={1.8} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[14.5px] font-semibold text-zinc-100">{f.title}</div>
              <div className="text-[12.5px] leading-snug text-zinc-500">{f.sub}</div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-zinc-600 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-zinc-200" strokeWidth={1.8} />
          </Link>
        ))}
      </section>

      {/* ================= ASYMMETRIC WORKBENCH ================= */}
      <div className="grid gap-6 lg:grid-cols-[1.65fr_1fr]">
        {/* Left: Primary operational queue */}
        <div className="space-y-6">
          {(user.role === "approver" || user.role === "admin") && decisionPending.length > 0 && (
            <Card className="!p-0 overflow-hidden">
              <div className="border-b border-white/8 px-5 py-4">
                <SectionTitle
                  title="Awaiting your decision"
                  hint="Assessments signed off by a reviewer and queued for approval"
                  right={<Scale className="h-4 w-4 text-zinc-400" strokeWidth={1.8} />}
                  className="mb-0"
                />
              </div>
              <div className="divide-y divide-white/[0.06]">
                {decisionPending.slice(0, 4).map((a) => (
                  <Link
                    key={a.id}
                    href={`/assessments/${a.id}`}
                    className="group flex items-center gap-3 px-5 py-3.5 transition-colors duration-300 hover:bg-white/[0.03]"
                  >
                    <ClipboardCheck className="h-4 w-4 shrink-0 text-zinc-400" strokeWidth={1.8} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[14.5px] font-medium text-zinc-100">
                        {vendorName.get(a.vendorId) ?? `Vendor #${a.vendorId}`} · v{a.version}
                      </div>
                      <div className="text-[12.5px] text-zinc-500">
                        Decision pending{a.submittedAt ? ` · submitted ${fmtDate(a.submittedAt)}` : ""}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-zinc-600 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-zinc-200" strokeWidth={1.8} />
                  </Link>
                ))}
              </div>
            </Card>
          )}

          <Card className="!p-0 overflow-hidden">
            <div className="border-b border-white/8 px-5 py-4">
              <SectionTitle
                title="Priority review queue"
                hint="Ranked by inherent exposure score"
                right={<Link href="/vendors" className="text-[13.5px] font-medium text-zinc-300 hover:text-white">Full register →</Link>}
                className="mb-0"
              />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[14.5px]">
                <thead>
                  <tr className="border-b border-white/8 text-[11.5px] uppercase tracking-wider text-zinc-500">
                    <th className="px-5 py-2.5 font-medium">Vendor</th>
                    <th className="px-3 py-2.5 font-medium">Services</th>
                    <th className="px-3 py-2.5 font-medium">Inherent</th>
                    <th className="px-3 py-2.5 font-medium">Status</th>
                    <th className="px-5 py-2.5 font-medium">Next reassessment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {priority.map((s) => {
                    const due = daysFromNow(s.vendor.nextReassessmentAt);
                    return (
                      <tr key={s.vendor.id} className="hover-row">
                        <td className="px-5 py-3.5">
                          <Link href={`/vendors/${s.vendor.id}`} className="font-medium text-zinc-100 hover:text-white">{s.vendor.name}</Link>
                          <div className="text-[12.5px] text-zinc-500">{s.vendor.category}</div>
                        </td>
                        <td className="px-3 py-3.5 text-[13.5px] text-zinc-400">{s.deps.length} service{s.deps.length === 1 ? "" : "s"}</td>
                        <td className="px-3 py-3.5"><TierBadge tier={s.inherent.tier} score={s.inherent.score} /></td>
                        <td className="px-3 py-3.5"><VendorStatusPill status={s.vendor.status} /></td>
                        <td className="px-5 py-3.5">
                          {s.vendor.nextReassessmentAt ? (
                            <span className={cn("flex items-center gap-1.5 text-[13.5px]", due != null && due <= 30 ? "text-amber-300/90" : "text-zinc-400")}>
                              <CalendarClock className="h-3.5 w-3.5" strokeWidth={1.8} />
                              {fmtDate(s.vendor.nextReassessmentAt)}
                              {due != null && due <= 30 && <span className="font-mono text-[11.5px]">({due}d)</span>}
                            </span>
                          ) : (
                            <span className="text-[13.5px] text-zinc-600">Not scheduled</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {attentionEvidence.length > 0 && (
            <Card className="!p-0 overflow-hidden">
              <div className="border-b border-white/8 px-5 py-4">
                <SectionTitle
                  title="Evidence needing attention"
                  hint="Expired or unverified items reduce assessment confidence without auto-failing controls"
                  right={<AlertTriangle className="h-4 w-4 text-amber-300/80" strokeWidth={1.8} />}
                  className="mb-0"
                />
              </div>
              <div className="grid gap-px bg-blue-200/10 sm:grid-cols-2">
                {attentionEvidence.slice(0, 6).map(({ ev, vendorName }) => (
                  <Link
                    key={ev.id}
                    href={`/vendors/${ev.vendorId}#evidence`}
                    className="bg-[#0a1529]/80 px-5 py-3.5 transition-colors duration-300 hover:bg-[#10203d]/85"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[14px] font-medium text-zinc-100">{ev.title}</span>
                      <EvidencePill status={effectiveEvidenceStatus(ev.status, ev.validUntil)} />
                    </div>
                    <div className="mt-1 text-[12.5px] text-zinc-500">
                      {vendorName} · valid until {fmtDate(ev.validUntil)}
                    </div>
                  </Link>
                ))}
              </div>
            </Card>
          )}
        </div>

        {/* Right: Telemetry & audit rail */}
        <div className="space-y-6">
          <Card className="!p-0 overflow-hidden">
            <div className="border-b border-white/8 px-5 py-4">
              <SectionTitle title="Portfolio telemetry" hint="Tier distribution & evidence freshness" className="mb-0" />
            </div>
            <div className="divide-y divide-white/8">
              <div className="p-5">
                <div className="mb-2 text-[12.5px] font-medium uppercase tracking-wider text-zinc-500">Inherent exposure by tier</div>
                <TierDistributionChart data={tierData} />
              </div>
              <div className="p-5">
                <div className="mb-2 text-[12.5px] font-medium uppercase tracking-wider text-zinc-400">Evidence freshness</div>
                <EvidenceDonut data={evData} />
                <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-blue-200/10 pt-3">
                  {evData.map((d) => (
                    <div key={d.name} className="flex items-center justify-between gap-2 text-[13px] text-slate-300">
                      <span className="flex items-center gap-1.5 truncate">
                        <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: d.fill }} />
                        <span className="truncate">{d.name}</span>
                      </span>
                      <span className="font-mono tabular-nums text-slate-200">{d.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          <Card className="!p-0 overflow-hidden">
            <div className="border-b border-white/8 px-5 py-4">
              <SectionTitle title="Resilience readiness watch" hint="Kept separate from cyber risk rating" className="mb-0" />
            </div>
            <div className="p-4">
              {resilienceAtRisk.length === 0 ? (
                <EmptyState title="No vendors at risk" hint="Continuity plans and exercises look healthy." />
              ) : (
                <ul className="space-y-2">
                  {resilienceAtRisk.slice(0, 5).map((s) => (
                    <li key={s.vendor.id}>
                      <Link href={`/vendors/${s.vendor.id}#resilience`} className="group flex items-center gap-3 rounded-xl border border-blue-200/12 bg-blue-950/35 px-3.5 py-2.5 transition-colors duration-300 hover:border-blue-200/25 hover:bg-blue-900/40">
                        <Flame className="h-4 w-4 shrink-0 text-rose-400/80" strokeWidth={1.8} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-[14.5px] font-medium text-zinc-100">{s.vendor.name}</div>
                          <div className="text-[12.5px] text-zinc-500">
                            Readiness <span className="font-mono">{s.resilience.score ?? "—"}</span>/100
                          </div>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 text-zinc-600 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:text-zinc-200" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Card>

          <Card className="!p-0 overflow-hidden">
            <div className="border-b border-white/8 px-5 py-4">
              <SectionTitle title="Recent activity" hint="Immutable audit trail" className="mb-0" />
            </div>
            <div className="p-5">
              {recent.length === 0 ? (
                <EmptyState title="No activity yet" />
              ) : (
                <ol className="relative space-y-4 border-l border-blue-200/15 pl-5">
                  {recent.map((e) => (
                    <li key={e.id} className="relative">
                      <span className="absolute -left-[25px] top-1.5 h-2 w-2 rounded-full border-2 border-[#0c172c] bg-blue-300/80" />
                      <div className="text-[13.5px] font-medium text-zinc-200">{e.action}</div>
                      <div className="mt-0.5 line-clamp-2 text-[12.5px] leading-snug text-zinc-500">{e.detail}</div>
                      <div className="mt-1 text-[11.5px] uppercase tracking-wider text-zinc-600">
                        {e.actorName} · {fmtDate(e.createdAt)}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function buildFocusCards(
  role: string,
  stats: {
    decisionPending: number;
    inReview: number;
    attentionEvidence: number;
    overdueActions: number;
    resilienceAtRisk: number;
    reassessmentsDue: number;
  },
) {
  if (role === "approver") {
    return [
      { href: "/assessments", icon: Inbox, title: `${stats.decisionPending} decision${stats.decisionPending === 1 ? "" : "s"} pending`, sub: "Reviewer-signed assessments waiting on you" },
      { href: "/exceptions", icon: Scale, title: "Exception approvals", sub: "Proposed risk exceptions needing a decision" },
      { href: "/reports/generated", icon: FileBarChart, title: "Audit reports", sub: "Generate & print decision-ready reports" },
    ];
  }
  if (role === "reviewer") {
    return [
      { href: "/assessments", icon: ClipboardCheck, title: `${stats.inReview} in review`, sub: "Verify evidence & rationale, then send for decision" },
      { href: "/actions", icon: AlertTriangle, title: `${stats.overdueActions} overdue actions`, sub: "Remediation commitments past their due date" },
      { href: "/monitoring", icon: Flame, title: "Incidents & triggers", sub: "Raise or resolve reassessment triggers" },
    ];
  }
  if (role === "auditor") {
    return [
      { href: "/reports/generated", icon: FileBarChart, title: "Audit reports", sub: "Point-in-time, printable audit snapshots" },
      { href: "/compliance", icon: ClipboardCheck, title: "Compliance matrix", sub: "Standards × vendor coverage heatmap" },
      { href: "/monitoring", icon: Flame, title: "Monitoring log", sub: "Incidents, fourth parties and triggers (read-only)" },
    ];
  }
  return [
    { href: "/assessments", icon: Inbox, title: `${stats.decisionPending} awaiting decision`, sub: "Assessments sent for human approval" },
    { href: "/vendors", icon: Flame, title: `${stats.reassessmentsDue} reassessments ≤ 45d`, sub: "Scheduled reviews due soon" },
    { href: "/compliance", icon: ClipboardCheck, title: "Regulatory coverage", sub: "Standards applicability & gaps across portfolio" },
  ];
}
