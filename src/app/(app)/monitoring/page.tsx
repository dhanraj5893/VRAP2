import { redirect } from "next/navigation";
import { requireUser, can } from "@/lib/auth";
import { listMonitoring } from "@/lib/data";
import { addIncidentAction, updateIncidentStatusAction, addSubProcessorAction, removeSubProcessorAction, raiseTriggerAction, resolveTriggerAction, toggleAutoRenewalAction } from "@/app/actions";
import { SeverityPill, Card, SectionTitle, Pill } from "@/components/ui";
import { AlertTriangle, MoreHorizontal, Play, RefreshCwOff } from "lucide-react";
import { cn, fmtDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function MonitoringPage() {
  const user = await requireUser();
  if (user.role !== "admin" && user.role !== "reviewer" && user.role !== "auditor")
    redirect("/");

  const canManage = can(user, "manageMonitoring");

  const { subProcessors, incidents, triggers, vendors: vends } = await listMonitoring();
  const vendorById = new Map(vends.map((v) => [v.id, v.name]));

  const openIncidents = incidents.filter((i) => i.inc.status !== "closed");
  const activeTriggers = triggers.filter((t) => t.trg.status === "open");
  const unsignedSubs = subProcessors.filter((s) => s.sp.dpaStatus !== "signed");
  const manualRenewalVendors = vends.filter((v) => !v.contractAutoRenewal);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header>
        <div className="text-[12.5px] font-medium uppercase tracking-[0.18em] text-zinc-400">
          Continuous monitoring
        </div>
        <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-zinc-50">
          Incidents, fourth parties & triggers
        </h1>
        <p className="mt-1 text-[14.5px] text-zinc-500">
          Track vendor incidents, sub-processors (fourth parties), and reassessment triggers.
          High/critical incidents automatically raise a trigger.{" "}
          <span className="text-zinc-400">Reviewer+</span> only.
        </p>
      </header>

      <div className="grid gap-3 lg:grid-cols-4">
        <Stat card label="Open incidents" value={openIncidents.length} tone="danger" icon={<AlertTriangle className="h-4 w-4" />} />
        <Stat card label="Open triggers" value={activeTriggers.length} tone="warn" icon={<Play className="h-4 w-4" />} />
        <Stat card label="Auto-renewal disabled" value={manualRenewalVendors.length} tone="warn" icon={<RefreshCwOff className="h-4 w-4" />} />
        <Stat card label="Unsigned DPAs" value={unsignedSubs.length} tone="default" icon={<MoreHorizontal className="h-4 w-4" />} />
      </div>

      {/* Contract Auto-Renewal & Expiry Governance */}
      <Card>
        <SectionTitle
          title="Contract auto-renewal & expiration controls"
          hint="Disable auto-renewal to require manual risk review before contract rollover."
        />
        <div className="grid gap-2.5 md:grid-cols-2 lg:grid-cols-3">
          {vends.map((v) => (
            <div
              key={v.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/8 bg-white/[0.02] px-3.5 py-2.5"
            >
              <div className="min-w-0">
                <a href={`/vendors/${v.id}`} className="block truncate text-[13.5px] font-medium text-zinc-100 hover:underline">
                  {v.name}
                </a>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11.5px] text-zinc-500">
                  {v.contractAutoRenewal ? (
                    <Pill label="Auto-renewal ON" cls="border-emerald-400/25 bg-emerald-400/10 text-emerald-300" />
                  ) : (
                    <Pill label="Auto-renewal OFF · Manual alert" cls="border-amber-400/30 bg-amber-400/10 text-amber-300" />
                  )}
                  {v.contractEnd && <span>Ends {fmtDate(v.contractEnd)}</span>}
                </div>
              </div>
              {canManage && (
                <form action={toggleAutoRenewalAction} className="shrink-0">
                  <input type="hidden" name="vendorId" value={v.id} />
                  <button
                    type="submit"
                    className={cn(
                      "rounded-lg border px-2.5 py-1 text-[11.5px] font-medium transition-colors",
                      v.contractAutoRenewal
                        ? "border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
                        : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20",
                    )}
                  >
                    {v.contractAutoRenewal ? "Disable" : "Enable"}
                  </button>
                </form>
              )}
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Incidents */}
        <Card className="!p-0 flex flex-col overflow-hidden">
          <div className="border-b border-white/8 px-5 py-4">
            <SectionTitle title="Incidents" hint="Recorded vendor incidents" className="mb-0" />
          </div>
          {canManage && (
            <form action={addIncidentAction} className="space-y-2 border-b border-white/8 bg-white/[0.015] px-5 py-4">
              <select name="vendorId" required defaultValue="" className="w-full rounded-lg border border-white/10 bg-white/4 px-2.5 py-2 text-[13px] text-zinc-100 outline-none focus:border-white/35">
                <option value="" disabled>Select vendor…</option>
                {vends.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
              <div className="grid gap-2 sm:grid-cols-2">
                <input name="title" placeholder="Incident title" className="w-full rounded-lg border border-white/10 bg-white/4 px-2.5 py-2 text-[13px] text-zinc-100 placeholder-zinc-500 outline-none focus:border-white/35" required />
                <select name="severity" className="w-full rounded-lg border border-white/10 bg-white/4 px-2.5 py-2 text-[13px] text-zinc-100 outline-none focus:border-white/35">
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
              <div className="flex items-center gap-2">
                <input name="occurredAt" type="date" className="flex-1 rounded-lg border border-white/10 bg-white/4 px-2.5 py-2 text-[13px] text-zinc-100 outline-none focus:border-white/35" />
                <button className="shrink-0 rounded-lg border border-white/15 bg-white/[0.08] px-3 py-2 text-[12.5px] font-medium text-zinc-200 transition-colors hover:bg-white/15">Record</button>
              </div>
            </form>
          )}
          <div className="flex-1 divide-y divide-white/5 px-5 py-3 max-h-[420px] overflow-y-auto">
            {incidents.length === 0 ? (
              <div className="text-[12.5px] text-zinc-500 text-center py-6">No incidents recorded.</div>
            ) : (
              incidents.map((i) => {
                const v = vendorById.get(i.inc.vendorId);
                return (
                  <div key={i.inc.id} className="py-3 first:pt-1 last:pb-1">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="text-[13.5px] font-medium text-zinc-200 truncate">{i.inc.title}</div>
                      <SeverityPill severity={i.inc.severity} />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[12px] text-zinc-500">
                      <span>{v}</span>
                      <span>·</span>
                      <span>{i.inc.status}</span>
                      <span>·</span>
                      <span>{i.inc.occurredAt ? new Date(i.inc.occurredAt).toISOString().slice(0, 10) : "—"}</span>
                    </div>
                    <form action={updateIncidentStatusAction} className="mt-2 flex gap-1.5">
                      <input type="hidden" name="id" value={String(i.inc.id)} />
                      <select name="status" defaultValue={i.inc.status} className="rounded-lg border border-white/10 bg-white/4 px-2 py-1 text-[12px] text-zinc-200 outline-none focus:border-white/35">
                        <option value="open">Open</option>
                        <option value="investigating">Investigating</option>
                        <option value="contained">Contained</option>
                        <option value="closed">Closed</option>
                      </select>
                      <button className="rounded-lg bg-white/5 px-2.5 py-1 text-[12px] font-medium text-zinc-300 hover:bg-white/10">Save</button>
                    </form>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        {/* Fourth parties */}
        <Card className="!p-0 flex flex-col overflow-hidden">
          <div className="border-b border-white/8 px-5 py-4">
            <SectionTitle title="Sub-processors" hint="Vendor&rsquo;s fourth parties" className="mb-0" />
          </div>
          {canManage && (
            <form action={addSubProcessorAction} className="space-y-2 border-b border-white/8 bg-white/[0.015] px-5 py-4">
              <select name="vendorId" required defaultValue="" className="w-full rounded-lg border border-white/10 bg-white/4 px-2.5 py-2 text-[13px] text-zinc-100 outline-none focus:border-white/35">
                <option value="" disabled>Select vendor…</option>
                {vends.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
              <div className="grid gap-2 sm:grid-cols-2">
                <input name="name" placeholder="Name" className="w-full rounded-lg border border-white/10 bg-white/4 px-2.5 py-2 text-[13px] text-zinc-100 placeholder-zinc-500 outline-none focus:border-white/35" required />
                <input name="country" placeholder="Country" className="w-full rounded-lg border border-white/10 bg-white/4 px-2.5 py-2 text-[13px] text-zinc-100 placeholder-zinc-500 outline-none focus:border-white/35" />
              </div>
              <input name="purpose" placeholder="Purpose" className="w-full rounded-lg border border-white/10 bg-white/4 px-2.5 py-2 text-[13px] text-zinc-100 placeholder-zinc-500 outline-none focus:border-white/35" />
              <div className="grid gap-2 sm:grid-cols-2">
                <input name="dataCategories" placeholder="Data categories" className="w-full rounded-lg border border-white/10 bg-white/4 px-2.5 py-2 text-[13px] text-zinc-100 placeholder-zinc-500 outline-none focus:border-white/35" />
                <select name="dpaStatus" className="w-full rounded-lg border border-white/10 bg-white/4 px-2.5 py-2 text-[13px] text-zinc-100 outline-none focus:border-white/35">
                  <option value="not_signed">DPA not signed</option>
                  <option value="signed">DPA signed</option>
                  <option value="na">N/A</option>
                </select>
              </div>
              <button className="w-full rounded-lg border border-white/15 bg-white/[0.08] px-3 py-2 text-[12.5px] font-medium text-zinc-200 transition-colors hover:bg-white/15">Register sub-processor</button>
            </form>
          )}
          <div className="flex-1 divide-y divide-white/5 px-5 py-3 max-h-[420px] overflow-y-auto">
            {subProcessors.length === 0 ? (
              <div className="text-[12.5px] text-zinc-500 text-center py-6">No sub-processors registered.</div>
            ) : (
              subProcessors.map((s) => {
                const v = vendorById.get(s.sp.vendorId);
                const dpaOk = s.sp.dpaStatus === "signed";
                return (
                  <div key={s.sp.id} className="py-3 first:pt-1 last:pb-1">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="text-[13.5px] font-medium text-zinc-200 truncate">{s.sp.name}</div>
                      <Pill label={dpaOk ? "DPA signed" : "DPA not signed"} cls={dpaOk ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300 text-[11.5px] px-2 py-0.5 shrink-0" : "border-rose-400/30 bg-rose-400/10 text-rose-300 text-[11.5px] px-2 py-0.5 shrink-0"} />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[12px] text-zinc-500">
                      <span>{v}</span>
                      {s.sp.country && <><span>·</span><span>{s.sp.country}</span></>}
                      {s.sp.dataCategories && <><span>·</span><span>{s.sp.dataCategories}</span></>}
                    </div>
                    <form action={removeSubProcessorAction} className="mt-2">
                      <input type="hidden" name="id" value={String(s.sp.id)} />
                      <input type="hidden" name="vendorId" value={String(s.sp.vendorId)} />
                      <button className="rounded-lg bg-white/5 px-2.5 py-1 text-[12px] font-medium text-zinc-400 hover:bg-rose-400/8 hover:text-rose-300">Remove</button>
                    </form>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        {/* Triggers */}
        <Card className="!p-0 flex flex-col overflow-hidden">
          <div className="border-b border-white/8 px-5 py-4">
            <SectionTitle title="Reassessment triggers" hint="Open triggers ready to convert or dismiss" className="mb-0" />
          </div>
          {canManage && (
            <form action={raiseTriggerAction} className="space-y-2 border-b border-white/8 bg-white/[0.015] px-5 py-4">
              <select name="vendorId" required defaultValue="" className="w-full rounded-lg border border-white/10 bg-white/4 px-2.5 py-2 text-[13px] text-zinc-100 outline-none focus:border-white/35">
                <option value="" disabled>Select vendor…</option>
                {vends.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
              </select>
              <div className="grid gap-2 sm:grid-cols-2">
                <input name="reason" placeholder="Trigger reason" className="w-full rounded-lg border border-white/10 bg-white/4 px-2.5 py-2 text-[13px] text-zinc-100 placeholder-zinc-500 outline-none focus:border-white/35" required />
                <select name="triggerType" className="w-full rounded-lg border border-white/10 bg-white/4 px-2.5 py-2 text-[13px] text-zinc-100 outline-none focus:border-white/35">
                  <option value="manual">Manual</option>
                  <option value="incident">Incident</option>
                  <option value="evidence_expiry">Evidence expiry</option>
                  <option value="contract_change">Contract change</option>
                  <option value="regulatory">Regulatory</option>
                  <option value="scheduled">Scheduled</option>
                </select>
              </div>
              <button className="w-full rounded-lg border border-white/15 bg-white/[0.08] px-3 py-2 text-[12.5px] font-medium text-zinc-200 transition-colors hover:bg-white/15">Raise trigger</button>
            </form>
          )}
          <div className="flex-1 divide-y divide-white/5 px-5 py-3 max-h-[420px] overflow-y-auto">
            {triggers.length === 0 ? (
              <div className="text-[12.5px] text-zinc-500 text-center py-6">No triggers.</div>
            ) : (
              triggers.map((t) => {
                const v = vendorById.get(t.trg.vendorId);
                return (
                  <div key={t.trg.id} className="py-3 first:pt-1 last:pb-1">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <div className="text-[13.5px] font-medium text-zinc-200 truncate">{t.trg.reason}</div>
                      <Pill label={t.trg.triggerType} cls="border-white/8 bg-white/5 text-zinc-400 text-[11.5px] px-2 py-0.5 shrink-0" />
                    </div>
                    <div className="flex items-center gap-2 text-[12px] text-zinc-500">
                      <span>{v}</span>
                      <span>·</span>
                      <span>{t.trg.status}</span>
                    </div>
                    <form action={resolveTriggerAction} className="mt-2 flex gap-1.5">
                      <input type="hidden" name="id" value={String(t.trg.id)} />
                      <button name="decision" value="converted" className="rounded-lg bg-emerald-400/8 px-2.5 py-1 text-[12px] font-medium text-emerald-300 hover:bg-emerald-400/15">Convert → assess</button>
                      <button name="decision" value="dismissed" className="rounded-lg bg-white/5 px-2.5 py-1 text-[12px] font-medium text-zinc-400 hover:bg-white/10">Dismiss</button>
                    </form>
                  </div>
                );
              })
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function Stat({ card, label, value, tone = "default", icon }: { card?: boolean; label: string; value: number; tone?: "default" | "warn" | "danger" | "good"; icon?: React.ReactNode }) {
  const toneCls = tone === "danger" ? "text-rose-300 border-rose-400/20" : tone === "warn" ? "text-amber-300 border-amber-400/20" : tone === "good" ? "text-emerald-300 border-emerald-400/20" : "text-zinc-100 border-white/8";
  return (
    <div className="rounded-lg border px-4 py-4">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[12.5px] uppercase tracking-wider text-zinc-500 font-medium">{label}</div>
        {icon && <div className="opacity-70">{icon}</div>}
      </div>
      <div className={cn("mt-2 font-mono text-[24px] font-semibold leading-none", toneCls)}>{value}</div>
    </div>
  );
}

