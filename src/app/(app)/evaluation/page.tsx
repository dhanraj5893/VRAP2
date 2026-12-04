import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { listEvaluation } from "@/lib/data";
import { submitEvaluationAction, addEvaluationTaskAction } from "@/app/actions";
import { Card, SectionTitle, Pill } from "@/components/ui";
import { Star, BarChart3, MessageSquare } from "lucide-react";

export const dynamic = "force-dynamic";

const RATING_FIELDS: { key: string; label: string }[] = [
  { key: "taskCompletion", label: "Completion" },
  { key: "ease", label: "Ease of use" },
  { key: "clarity", label: "Clarity" },
  { key: "traceability", label: "Traceability" },
  { key: "usefulness", label: "Usefulness" },
];

export default async function EvaluationPage() {
  const user = await requireUser();
  const { tasks, feedback } = await listEvaluation();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header>
        <div className="text-[12.5px] font-medium uppercase tracking-[0.18em] text-zinc-400">
          Hackathon walkthrough
        </div>
        <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-zinc-50">
          Guided scenarios &amp; feedback
        </h1>
        <p className="mt-1 text-[14.5px] text-zinc-500">
          Try the end-to-end third-party risk scenarios below and share feedback on the workflow.{" "}
          <span className="text-zinc-400">Open to all signed-in users</span>.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat card label="Scenarios" value={tasks.length} tone="default" icon={<BarChart3 className="h-4 w-4 text-zinc-200" />} />
        <Stat card label="Feedback received" value={feedback.length} tone="default" icon={<MessageSquare className="h-4 w-4 text-sky-300" />} />
        <Stat card label="Avg. usefulness" value={avg(feedback, "usefulness")} tone="default" suffix="/ 5" icon={<Star className="h-4 w-4 text-amber-300" />} />
      </div>

      {/* Task cards */}
      <Card className="!p-0 overflow-hidden">
        <div className="border-b border-white/8 px-5 py-4">
          <SectionTitle title="Interactive scenarios" hint="Walk through real TPRM workflows step by step" className="mb-0" />
        </div>
        {(user.role === "admin" || user.role === "reviewer") && (
          <form action={addEvaluationTaskAction} className="flex flex-wrap items-center gap-2 border-b border-white/8 bg-white/[0.015] px-5 py-3.5">
            <input name="title" placeholder="New scenario title" className="min-w-[200px] flex-1 rounded-lg border border-white/10 bg-white/4 px-3 py-2 text-[13.5px] text-zinc-100 placeholder-zinc-500 outline-none focus:border-white/35" required />
            <input name="position" type="number" defaultValue={String(tasks.length + 1)} className="w-20 rounded-lg border border-white/10 bg-white/4 px-3 py-2 text-[13.5px] text-zinc-100 outline-none focus:border-white/35" />
            <button className="shrink-0 rounded-lg border border-white/15 bg-white/[0.08] px-4 py-2 text-[13.5px] font-medium text-zinc-200 transition-colors hover:bg-white/15">Add scenario</button>
          </form>
        )}
        <div className="divide-y divide-white/6">
          {tasks.length === 0 ? (
            <div className="p-8 text-center text-[13.5px] text-zinc-500">No scenario tasks defined.</div>
          ) : (
            tasks.map((t) => (
              <div key={t.id} className="px-5 py-5">
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <div className="font-medium text-zinc-100">{t.title}</div>
                    <div className="text-[13px] text-zinc-500 mt-1">{t.scenario}</div>
                  </div>
                  <span className="shrink-0 rounded-full border border-white/8 bg-white/4 px-2.5 py-0.5 text-[11.5px] uppercase tracking-wider text-zinc-400">
                    Scenario {t.position}
                  </span>
                </div>
                <div className="text-[13.5px] leading-relaxed text-zinc-400 mb-2">{t.instructions}</div>
                <div className="text-[13px] font-medium text-zinc-200">Expected outcome: {t.expectedOutcome}</div>
                <form action={submitEvaluationAction} className="mt-4 space-y-3 rounded-xl border border-white/8 bg-white/[0.02] p-4">
                  <input type="hidden" name="taskId" value={String(t.id)} />
                  <div className="text-[11.5px] uppercase tracking-wider text-zinc-500 font-medium">Rate this scenario (1–5)</div>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    {RATING_FIELDS.map(({ key, label }) => (
                      <div key={key} className="flex flex-col gap-1.5">
                        <div className="text-[12.5px] text-zinc-400">{label}</div>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <label key={n} className="cursor-pointer">
                              <input type="radio" name={key} value={String(n)} className="peer sr-only" />
                              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/10 bg-white/4 text-[12.5px] font-medium text-zinc-400 transition-colors hover:border-white/35/50 hover:text-white peer-checked:border-white/35 peer-checked:bg-white/15 peer-checked:text-zinc-200">
                                {n}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <textarea
                    name="comments"
                    rows={2}
                    placeholder="Comments or suggestions (optional)"
                    className="w-full rounded-lg border border-white/10 bg-white/4 px-3 py-2 text-[13.5px] text-zinc-100 placeholder-zinc-500 outline-none focus:border-white/35"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <input name="respondentName" defaultValue={user.name} className="min-w-[160px] flex-1 rounded-lg border border-white/10 bg-white/4 px-3 py-2 text-[13.5px] text-zinc-100 outline-none focus:border-white/35" />
                    <input name="respondentRole" defaultValue={user.role} className="min-w-[120px] flex-1 rounded-lg border border-white/10 bg-white/4 px-3 py-2 text-[13.5px] text-zinc-100 outline-none focus:border-white/35" />
                    <button className="shrink-0 rounded-lg border border-white/15 bg-white/[0.08] px-4 py-2 text-[13.5px] font-medium text-zinc-200 transition-colors hover:bg-white/15">Submit feedback</button>
                  </div>
                </form>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Recent feedback */}
      <Card className="!p-0 overflow-hidden">
        <div className="border-b border-white/8 px-5 py-4">
          <SectionTitle title="Recent feedback" hint="Walkthrough responses from judges & reviewers" className="mb-0" />
        </div>
        <div className="divide-y divide-white/6">
          {feedback.length === 0 ? (
            <div className="p-6 text-center text-[13.5px] text-zinc-500">No feedback yet.</div>
          ) : (
            feedback.map((f) => (
              <div key={f.id} className="px-5 py-3">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium text-zinc-100 text-[13.5px]">{f.respondentName}</span>
                  <span className="text-[11.5px] text-zinc-500">{f.respondentRole}</span>
                  {f.taskId && <Pill label={`Task ${f.taskId}`} cls="border-white/8 bg-white/5 text-zinc-400 text-[11.5px] px-2 py-0.5" />}
                </div>
                <div className="flex gap-3 text-[12.5px] text-zinc-400 mb-2">
                  {RATING_FIELDS.map(({ key }) => {
                    const v = (f as Record<string, unknown>)[key];
                    return (
                      <span key={key} className="flex items-center gap-1">
                        {v == null ? "—" : String(v)}<Star className="h-3 w-3 fill-zinc-700" /> {key.charAt(0).toUpperCase() + key.slice(1)}
                      </span>
                    );
                  })}
                </div>
                {f.comments && <div className="text-[13px] text-zinc-400">“{f.comments}”</div>}
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}

function Stat({ card, label, value, tone = "default", suffix = "", icon }: { card?: boolean; label: string; value: number | string; tone?: "default" | "warn" | "danger" | "good"; suffix?: string; icon?: React.ReactNode }) {
  const toneCls = tone === "danger" ? "text-rose-300 border-rose-400/20" : tone === "warn" ? "text-amber-300 border-amber-400/20" : tone === "good" ? "text-emerald-300 border-emerald-400/20" : "text-zinc-100 border-white/8";
  return (
    <div className="rounded-lg border px-4 py-4 flex items-start justify-between gap-2">
      <div>
        <div className="text-[12.5px] uppercase tracking-wider text-zinc-500 font-medium">{label}</div>
        <div className="mt-1 flex items-end gap-1">
          <span className={cn("font-mono text-[24px] font-semibold leading-none", toneCls)}>{value}</span>
          <span className="text-[12.5px] text-zinc-500">{suffix}</span>
        </div>
      </div>
      {icon && <div className="opacity-70">{icon}</div>}
    </div>
  );
}

function cn(...classes: (string | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

function avg(items: any[], k: string) {
  const vals = items.filter((i) => i[k] != null).map((i) => i[k]);
  if (vals.length === 0) return "—";
  return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1);
}
