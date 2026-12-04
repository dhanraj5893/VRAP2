import { loginAction } from "@/app/actions";
import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { ShieldCheck, AlertCircle, CheckCircle2 } from "lucide-react";
import { LoginForm } from "@/components/login-form";

export const dynamic = "force-dynamic";

const ERROR_MESSAGES: Record<string, string> = {
  invalid: "Incorrect email or password. Please try again.",
  missing: "Enter both your email and password.",
  disabled: "This account has been deactivated. Contact an administrator.",
  nopassword: "This account has no password set yet. Ask an administrator to reset it.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const existing = await getSessionUser();
  if (existing) redirect("/");

  const params = await searchParams;
  const errorKey = typeof params.error === "string" ? params.error : undefined;
  const errorMessage = errorKey ? (ERROR_MESSAGES[errorKey] ?? "Sign-in failed. Please try again.") : null;

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#000000] px-4 py-8 sm:px-8">
      {/* Top minimal bar */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#181818] text-zinc-100">
            <ShieldCheck className="h-4.5 w-4.5" strokeWidth={2} />
          </div>
          <div>
            <div className="font-display text-[15px] font-semibold tracking-tight text-zinc-100">VRAP</div>
            <div className="text-[10px] uppercase tracking-[0.18em] text-zinc-500">Vendor Risk Portal</div>
          </div>
        </div>
        <span className="rounded-full border border-white/10 bg-[#181818] px-3 py-1 text-[11px] font-medium text-zinc-400">
          Hackathon Showcase
        </span>
      </header>

      {/* Main centered split */}
      <main className="mx-auto my-10 grid w-full max-w-5xl items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="max-w-[680px]">
          <h1 className="font-display bg-gradient-to-r from-white to-[#9B9B9B] bg-clip-text text-4xl font-semibold leading-[1.08] tracking-tight text-transparent sm:text-5xl">
            Traceable third party
            <br />
            risk governance,
            <br />
            with human decisions.
          </h1>
          <p className="mt-5 max-w-[680px] text-[15px] leading-relaxed text-zinc-400">
            Vendor intake, tailored questionnaires, evidence freshness, explainable scoring, and
            resilience readiness connected directly to the business services each supplier supports.
          </p>

          <div className="mt-8 grid gap-3 sm:grid-cols-3">
            {[
              { title: "Explainable scoring", desc: "Inherent to residual trace" },
              { title: "Evidence freshness", desc: "Confidence without auto-fail" },
              { title: "Least privilege", desc: "Five server-enforced roles" },
            ].map((item) => (
              <div key={item.title} className="rounded-xl border border-white/8 bg-[#181818] p-3.5">
                <div className="flex items-center gap-1.5 text-[12px] font-medium text-zinc-200">
                  <CheckCircle2 className="h-3.5 w-3.5 text-zinc-400" strokeWidth={1.8} />
                  {item.title}
                </div>
                <div className="mt-1 text-[11px] text-zinc-500">{item.desc}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="w-full rounded-2xl border border-white/10 bg-[#181818] p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="font-display text-xl font-semibold tracking-tight text-zinc-100">Sign in</h2>
            <p className="mt-1 text-[12.5px] text-zinc-500">
              Select a demo persona or enter credentials manually.
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-[12.5px] leading-snug text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={1.8} />
              <span>{errorMessage}</span>
            </div>
          )}

          <LoginForm loginAction={loginAction} />
        </div>
      </main>

      {/* Footer */}
      <footer className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 border-t border-white/8 pt-5 text-[11px] text-zinc-600">
        <span>VRAP · Vendor Risk Assessment Portal</span>
        <span>Demonstration dataset · All approval decisions remain with human reviewers</span>
      </footer>
    </div>
  );
}
