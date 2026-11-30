import Link from "next/link";
import { Graph, ShieldWarning } from "@phosphor-icons/react/dist/ssr";
import { requireUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { listServicesWithDeps } from "@/lib/data";
import { Card, Pill, SectionTitle } from "@/components/ui";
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
  const rows = await listServicesWithDeps();

  return (
    <div className="space-y-6">
      <header>
        <div className="caption-4 uppercase tracking-widest text-teal-400">Dependency map</div>
        <h1 className="heading-4 hero-text-gradient mt-2">Business services &amp; vendor dependencies</h1>
        <p className="caption-2 mt-1 text-zinc-400">
          Vendor risk is prioritised by the services that depend on each supplier so concentration points stay visible.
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
                    <Graph size={16} weight="duotone" className="text-teal-400" />
                    <h3 className="title-3 font-semibold text-zinc-100">{service.name}</h3>
                  </div>
                  <p className="mt-1 text-[12px] leading-snug text-zinc-500">{service.description}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <Pill label={service.criticality} cls={CRIT_CLS[service.criticality]} />
                  {service.rtoHours != null && <span className="text-[10px] text-zinc-500">RTO {service.rtoHours}h</span>}
                </div>
              </div>

              <div className="mt-3 border-t border-white/6 pt-3">
                {deps.length === 0 ? (
                  <p className="text-[12px] text-zinc-600">No vendor dependencies mapped.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {deps.map((d) => (
                      <li key={d.vs.id} className="flex items-center gap-2 text-[12.5px]">
                        <span className={cn("h-1.5 w-1.5 rounded-full", d.vs.dependencyLevel === "primary" ? "bg-teal-400" : d.vs.dependencyLevel === "partial" ? "bg-sky-400" : "bg-zinc-500")} />
                        <Link href={`/vendors/${d.vs.vendorId}`} className="font-medium text-zinc-200 hover:text-teal-300">{d.vendorName}</Link>
                        <span className="text-[11px] text-zinc-500">
                          {d.vs.dependencyLevel}{d.vs.concentration != null ? ` · ~${d.vs.concentration}%` : ""}
                        </span>
                        {d.vs.concentration != null && d.vs.concentration >= 75 && (
                          <ShieldWarning size={14} weight="duotone" className="text-amber-300" />
                        )}
                      </li>
                    ))}
                  </ul>
                )}
                {singlePoint && (
                  <p className="caption-5 mt-3 flex items-start gap-2 rounded-lg border border-amber-400/20 bg-[#1f1f1f] px-3 py-2 text-amber-200">
                    <ShieldWarning size={15} weight="duotone" className="mt-px shrink-0 text-amber-300" />
                    Single point dependency on a {service.criticality} service. Consider a documented exit or fallback plan.
                  </p>
                )}
                {totalConc > 100 && deps.length > 1 && (
                  <p className="mt-2 text-[11px] text-zinc-600">Multiple primary providers — total stated concentration {totalConc}%.</p>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
