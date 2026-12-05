import Link from "next/link";
import { Clock, Network, Scale, ShieldAlert } from "lucide-react";
import { requireUser, can } from "@/lib/auth";
import { redirect } from "next/navigation";
import { listServicesWithDeps, listVendorSummaries } from "@/lib/data";
import { updateServiceBenchmarkWindowAction } from "@/app/actions";
import { Card, Pill, SectionTitle, TierBadge } from "@/components/ui";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const CRIT_CLS: Record<string, string> = {
  critical: "border-rose-400/30 bg-rose-400/10 text-rose-300",
  high: "border-orange-400/30 bg-orange-400/10 text-orange-300",
  medium: "border-amber-400/30 bg-amber-400/10 text-amber-200",
  low: "border-sky-400/30 bg-sky-400/10 text-sky-300",
};

export default async function ServicesPage() {
  const user = await requireUser();
  if (user.role === "vendor") redirect("/");
  const [rows, summaries] = await Promise.all([listServicesWithDeps(), listVendorSummaries()]);
  const canManage = can(user, "intake");

  // Group vendors by service category for same-kind peer benchmarking
  const byCategory = new Map<string, typeof summaries>();
  for (const s of summaries) {
    const cat = s.vendor.category || "General";
    const list = byCategory.get(cat) ?? [];
    list.push(s);
    byCategory.set(cat, list);
  }
  const benchmarkGroups = [...byCategory.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <div className="text-[12.5px] font-medium uppercase tracking-[0.18em] text-zinc-400">Dependency map</div>
        <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-zinc-50">Business services &amp; vendor dependencies</h1>
        <p className="mt-1 text-[14.5px] text-zinc-500">
          Vendor risk is prioritised by the services that depend on each supplier — concentration points are surfaced, not buried.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        {rows.map(({ service, deps }) => {
          const totalConc = deps.filter((d) => d.vs.dependencyLevel === "primary").reduce((s, d) => s + (d.vs.concentration ?? 0), 0);
          const singlePoint = deps.length === 1 && deps[0].vs.dependencyLevel === "primary" && (service.criticality === "critical" || service.criticality === "high");
          return (
            <Card key={service.id} className="card-hover">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <Network className="h-4 w-4 text-zinc-300" strokeWidth={1.8} />
                    <h3 className="font-display text-[15px] font-semibold text-zinc-100">{service.name}</h3>
                  </div>
                  <p className="mt-1 text-[13.5px] leading-snug text-zinc-500">{service.description}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <Pill label={service.criticality} cls={CRIT_CLS[service.criticality]} />
                  {service.rtoHours != null && <span className="text-[11.5px] text-zinc-500">RTO {service.rtoHours}h</span>}
                  <span className="inline-flex items-center gap-1 text-[11.5px] text-teal-300/90">
                    <Clock className="h-3 w-3" /> {service.benchmarkWindowDays}d benchmark SLA
                  </span>
                </div>
              </div>

              {canManage && (
                <form action={updateServiceBenchmarkWindowAction} className="mt-3 flex items-center justify-between gap-2 rounded-lg border border-white/6 bg-white/[0.02] px-3 py-2">
                  <input type="hidden" name="serviceId" value={service.id} />
                  <span className="text-[12px] text-zinc-400">Benchmarking window (same-kind services):</span>
                  <div className="flex items-center gap-1.5">
                    <select name="benchmarkWindowDays" defaultValue={service.benchmarkWindowDays} className="select !w-auto !py-1 !text-[12px]">
                      {[14, 30, 45, 60, 90].map((d) => (
                        <option key={d} value={d}>{d} days</option>
                      ))}
                    </select>
                    <button type="submit" className="btn btn-ghost !py-1 !px-2.5 !text-[12px]">Save</button>
                  </div>
                </form>
              )}

              <div className="mt-3 border-t border-white/6 pt-3">
                {deps.length === 0 ? (
                  <p className="text-[13.5px] text-zinc-600">No vendor dependencies mapped.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {deps.map((d) => (
                      <li key={d.vs.id} className="flex items-center gap-2 text-[14px]">
                        <span className={cn("h-1.5 w-1.5 rounded-full", d.vs.dependencyLevel === "primary" ? "bg-zinc-200" : d.vs.dependencyLevel === "partial" ? "bg-sky-400" : "bg-zinc-500")} />
                        <Link href={`/vendors/${d.vs.vendorId}`} className="font-medium text-zinc-200 hover:text-white">{d.vendorName}</Link>
                        <span className="text-[12.5px] text-zinc-500">
                          {d.vs.dependencyLevel}{d.vs.concentration != null ? ` · ~${d.vs.concentration}%` : ""}
                        </span>
                        {d.vs.concentration != null && d.vs.concentration >= 75 && (
                          <ShieldAlert className="h-3.5 w-3.5 text-amber-300" strokeWidth={1.8} />
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                {singlePoint && (
                  <p className="mt-2.5 flex items-start gap-1.5 rounded-lg border border-amber-400/15 bg-amber-400/5 px-2.5 py-1.5 text-[12.5px] leading-snug text-amber-200/90">
                    <ShieldAlert className="mt-px h-3.5 w-3.5 shrink-0" />
                    Single-point dependency on a {service.criticality} service — consider a documented exit or fallback plan.
                  </p>
                )}
                {totalConc > 100 && deps.length > 1 && (
                  <p className="mt-2 text-[12.5px] text-zinc-600">Multiple primary providers — total stated concentration {totalConc}%.</p>
                )}
              </div>
            </Card>
          );
        })}
      </div>

      {/* Peer Benchmarking across Vendors of the Same Service Category */}
      <section className="space-y-4 pt-2">
        <div className="flex items-center gap-2">
          <Scale className="h-4 w-4 text-teal-300" />
          <SectionTitle
            title="Peer benchmarking — same kind of services"
            hint="Compare inherent exposure, resilience, and contract renewal posture across vendors in the same service category."
            className="mb-0"
          />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {benchmarkGroups.map(([category, peers]) => {
            const avgScore = Math.round(peers.reduce((acc, p) => acc + p.inherent.score, 0) / peers.length);
            const recommendedDays = peers.length > 1 ? 45 : 30;
            return (
              <Card key={category}>
                <div className="flex items-start justify-between gap-2 border-b border-white/8 pb-3">
                  <div>
                    <h3 className="font-display text-[15px] font-semibold text-zinc-100">{category}</h3>
                    <p className="text-[12.5px] text-zinc-500">
                      {peers.length} vendor{peers.length === 1 ? "" : "s"} · Category avg inherent score:{" "}
                      <span className="font-mono font-semibold text-zinc-200">{avgScore}</span>
                    </p>
                  </div>
                  <Pill
                    label={`${recommendedDays}d peer SLA`}
                    cls="border-teal-400/30 bg-teal-400/10 text-teal-300"
                  />
                </div>
                <div className="mt-3 space-y-2">
                  {peers.map((p) => {
                    const delta = p.inherent.score - avgScore;
                    const deltaLabel = delta === 0 ? "At peer avg" : delta > 0 ? `+${delta} above avg` : `${delta} below avg`;
                    const deltaCls =
                      delta > 5
                        ? "text-rose-300"
                        : delta < -5
                          ? "text-emerald-300"
                          : "text-zinc-400";
                    return (
                      <div
                        key={p.vendor.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-white/6 bg-white/[0.02] px-3 py-2 text-[13px]"
                      >
                        <div className="min-w-0">
                          <Link href={`/vendors/${p.vendor.id}`} className="font-medium text-zinc-100 hover:underline">
                            {p.vendor.name}
                          </Link>
                          <div className="mt-0.5 flex items-center gap-2 text-[11.5px] text-zinc-500">
                            <span className={deltaCls}>{deltaLabel}</span>
                            <span>·</span>
                            <span>{p.vendor.contractAutoRenewal ? "Auto-renewal ON" : "Auto-renewal OFF"}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-mono text-[13px] font-semibold text-zinc-200">{p.inherent.score}</span>
                          <TierBadge tier={p.inherent.tier} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
