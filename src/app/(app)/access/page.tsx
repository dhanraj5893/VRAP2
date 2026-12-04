import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { listUsers, listVendorNames } from "@/lib/data";
import { createUserAction, updateUserAction, toggleUserActiveAction, resetPasswordAction } from "@/app/actions";
import { Card, SectionTitle, Pill } from "@/components/ui";
import { PERMISSION_MATRIX } from "@/lib/auth";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AccessPage() {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/");

  const usersWithVendors = await listUsers();
  const vendorNames = await listVendorNames();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <div className="text-[12.5px] font-medium uppercase tracking-[0.18em] text-zinc-400">
          Access control
        </div>
        <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-zinc-50">
          Users & RBAC
        </h1>
        <p className="mt-1 text-[14.5px] text-zinc-500">
          Provision users, assign roles, and scope vendor representatives to a single vendor.
          Deactivated accounts cannot sign in. The full matrix below shows what each role can do.
        </p>
      </header>

      <div className="grid gap-3 lg:grid-cols-4">
        <Stat card label="Users" value={usersWithVendors.length} tone="default" />
        <Stat card label="Administrators" value={usersWithVendors.filter((u) => u.user.role === "admin").length} tone="default" />
        <Stat card label="Deactivated" value={usersWithVendors.filter((u) => !(u.user.isActive ?? true)).length} tone="warn" />
        <Stat card label="Vendor reps" value={usersWithVendors.filter((u) => u.user.role === "vendor").length} tone="default" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* User directory */}
        <Card className="!p-0 overflow-hidden lg:col-span-2">
          <div className="border-b border-white/8 px-5 py-4">
            <SectionTitle title="Directory" hint="All portal users" className="mb-0" />
          </div>
          <form action={createUserAction} className="border-b border-white/8 bg-white/[0.015] px-5 py-4 space-y-2.5">
            <div className="text-[12.5px] font-medium uppercase tracking-wider text-zinc-400">Provision new user</div>
            <div className="grid gap-2 sm:grid-cols-2">
              <input name="name" placeholder="Full name" className="w-full rounded-lg border border-white/10 bg-white/4 px-3 py-2 text-[13.5px] text-zinc-100 placeholder-zinc-500 outline-none focus:border-white/35" required />
              <input name="email" placeholder="email@demo.vrap" type="email" className="w-full rounded-lg border border-white/10 bg-white/4 px-3 py-2 text-[13.5px] text-zinc-100 placeholder-zinc-500 outline-none focus:border-white/35" required />
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              <select name="role" className="w-full rounded-lg border border-white/10 bg-white/4 px-3 py-2 text-[13.5px] text-zinc-100 outline-none focus:border-white/35">
                <option value="reviewer">Reviewer</option>
                <option value="approver">Approver</option>
                <option value="vendor">Vendor representative</option>
                <option value="auditor">Auditor</option>
                <option value="admin">Administrator</option>
              </select>
              <select name="vendorId" className="w-full rounded-lg border border-white/10 bg-white/4 px-3 py-2 text-[13.5px] text-zinc-100 outline-none focus:border-white/35">
                <option value="">No vendor scope</option>
                {vendorNames.map((v) => <option key={v.id} value={String(v.id)}>{v.name}</option>)}
              </select>
              <input name="password" type="password" placeholder="Temp password (min 6)" minLength={6} required autoComplete="new-password" className="w-full rounded-lg border border-white/10 bg-white/4 px-3 py-2 text-[13.5px] text-zinc-100 placeholder-zinc-500 outline-none focus:border-white/35" />
            </div>
            <div className="flex justify-end">
              <button className="rounded-lg border border-white/15 bg-white/[0.08] px-4 py-2 text-[13.5px] font-medium text-zinc-200 transition-colors hover:bg-white/15">Provision user</button>
            </div>
          </form>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[14px]">
              <thead>
                <tr className="border-b border-white/8 text-[11.5px] uppercase tracking-wider text-zinc-500">
                  <th className="px-5 py-3 font-medium">User</th>
                  <th className="px-3 py-3 font-medium">Role</th>
                  <th className="px-3 py-3 font-medium">Vendor scope</th>
                  <th className="px-3 py-3 font-medium">Status</th>
                  <th className="px-3 py-3 font-medium">Last login</th>
                  <th className="px-5 py-3 font-medium">Controls</th>
                </tr>
              </thead>
              <tbody>
                {usersWithVendors.map(({ user: u, vendorName }) => {
                  const active = u.isActive !== false;
                  return (
                    <tr key={u.id} className="border-b border-white/5 last:border-0 group">
                      <td className="px-5 py-3">
                        <div className="font-medium text-zinc-100">{u.name}</div>
                        <div className="text-[12.5px] text-zinc-500">{u.email}</div>
                      </td>
                      <td className="px-3 py-3">
                        <Pill label={u.role} cls="border-white/8 bg-white/6 text-zinc-400 text-[11.5px] px-2 py-0.5" />
                      </td>
                      <td className="px-3 py-3 text-zinc-400">{vendorName ?? "—"}</td>
                      <td className="px-3 py-3">
                        <form action={toggleUserActiveAction}>
                          <input type="hidden" name="id" value={String(u.id)} />
                          <button
                            name="active"
                            value={String(!active)}
                            formAction={toggleUserActiveAction}
                            className={cnBtn(
                              "rounded border px-2 py-1 text-[11.5px] font-medium",
                              active ? "border-rose-400/30 text-rose-300" : "border-emerald-400/30 text-emerald-300",
                              u.id === user.id ? "opacity-50 cursor-not-allowed" : "",
                            )}
                            disabled={u.id === user.id}
                          >
                            {active ? "Deactivate" : "Reactivate"}
                          </button>
                        </form>
                      </td>
                      <td className="px-3 py-3 text-[12.5px] text-zinc-500">
                        {u.lastLoginAt ? new Date(u.lastLoginAt).toISOString().slice(0, 10) : "Never"}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex flex-col gap-1.5">
                        <form action={updateUserAction} className="flex gap-1.5">
                          <input type="hidden" name="id" value={String(u.id)} />
                          <select name="role" defaultValue={u.role} className="rounded border border-white/10 bg-white/4 px-2 py-1.5 text-[11.5px] focus:border-white/35 outline-none">
                            {["admin", "reviewer", "approver", "vendor", "auditor"].map((r) => (
                              <option key={r} value={r}>{r}</option>
                            ))}
                          </select>
                          <select name="vendorId" className="rounded border border-white/10 bg-white/4 px-2 py-1.5 text-[11.5px] focus:border-white/35 outline-none">
                            <option value="">None</option>
                            {vendorNames.map((v) => (
                              <option key={v.id} value={String(v.id)}>{v.name}</option>
                            ))}
                          </select>
                          <button className="rounded bg-white/5 px-2 py-1.5 text-[11.5px] font-medium text-zinc-300 hover:bg-white/10">Save</button>
                        </form>
                        <form action={resetPasswordAction} className="flex gap-1.5">
                          <input type="hidden" name="id" value={String(u.id)} />
                          <input name="password" type="password" required minLength={6} autoComplete="new-password" placeholder="New password" className="w-24 rounded border border-white/10 bg-white/4 px-2 py-1.5 text-[11.5px] focus:border-white/35 outline-none" />
                          <button className="rounded bg-white/5 px-2 py-1.5 text-[11.5px] font-medium text-zinc-300 hover:bg-white/10">Reset password</button>
                        </form>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        {/* RBAC matrix */}
        <Card className="!p-0 overflow-hidden">
          <div className="border-b border-white/8 px-5 py-4">
            <SectionTitle title="Permission matrix" hint="What each role may do" className="mb-0" />
          </div>
          <div className="space-y-2.5 p-5 text-[13px]">
            {PERMISSION_MATRIX.map((p) => (
              <div key={p.action} className="flex items-center justify-between gap-3 border-b border-white/5 pb-2.5 last:border-0 last:pb-0">
                <div className="min-w-0 font-medium text-zinc-300">{p.label}</div>
                <div className="flex shrink-0 gap-1">
                  {["admin", "reviewer", "approver", "vendor", "auditor"].map((r) => (
                    <span
                      key={r}
                      title={r}
                      className={cnCell("inline-flex h-5 w-5 items-center justify-center rounded text-[9px] font-semibold", p.roles.includes(r as any))}
                    >
                      {r[0].toUpperCase()}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function Stat({ card, label, value, tone = "default" }: { card?: boolean; label: string; value: number; tone?: "default" | "warn" | "danger" | "good" }) {
  const toneCls = tone === "danger" ? "text-rose-300 border-rose-400/20" : tone === "warn" ? "text-amber-300 border-amber-400/20" : tone === "good" ? "text-emerald-300 border-emerald-400/20" : "text-zinc-100 border-white/8";
  return (
    <div className="rounded-lg border px-4 py-4">
      <div className="text-[12.5px] uppercase tracking-wider text-zinc-500 font-medium">{label}</div>
      <div className="mt-2 font-mono text-[24px] font-semibold leading-none {toneCls}">{value}</div>
    </div>
  );
}

function cnBtn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

function cnCell(cls: string, allowed: boolean) {
  return `${cls} ${allowed ? "bg-white/10 text-zinc-200 border-white/35/40" : "bg-white/4 text-zinc-500 border-white/6"}`;
}
