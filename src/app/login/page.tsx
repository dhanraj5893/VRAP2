import { db } from "@/db";
import { users } from "@/db/schema";
import { getSessionUser, setSession, clearSession } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  ShieldCheck,
  ArrowRight,
  CheckCircle,
  MagnifyingGlass,
  Scales,
  ArrowsClockwise,
} from "@phosphor-icons/react/dist/ssr";
import { ROLE_LABELS } from "@/lib/utils";
import { Reveal, TaglineReveal } from "@/components/motion";

export const dynamic = "force-dynamic";

const BENEFITS = [
  {
    icon: MagnifyingGlass,
    title: "Explainable risk scoring",
    description:
      "Every score traces directly from intake factors and verified control evidence to residual exposure without opaque black box weights.",
  },
  {
    icon: Scales,
    title: "Human approval accountability",
    description:
      "Automated checks flag stale or missing artifacts, while final approval, conditional sign off, and exception decisions stay with named reviewers.",
  },
  {
    icon: ArrowsClockwise,
    title: "Continuous evidence freshness",
    description:
      "Track SOC 2, ISO 27001, and business continuity test dates with automated expiry detection and scheduled reassessment windows.",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Register vendor and map services",
    detail:
      "Capture data sensitivity, access scope, and link each supplier to the internal business services it supports.",
  },
  {
    step: "02",
    title: "Issue tailored questionnaires",
    detail:
      "Collect structured responses and supporting artifacts with clear validity periods and reviewer clarification loops.",
  },
  {
    step: "03",
    title: "Approve with full audit trail",
    detail:
      "Review inherent versus residual risk alongside separate resilience readiness before issuing a formal decision.",
  },
];

const FAQS = [
  {
    q: "How does inherent risk differ from residual risk?",
    a: "Inherent risk reflects the vendor footprint before controls, such as personal data handling and system access. Residual risk adjusts that baseline using verified control evidence.",
  },
  {
    q: "Why is resilience readiness tracked separately?",
    a: "A supplier can maintain strong cybersecurity controls while lacking tested disaster recovery or continuity plans. Separating resilience keeps operational continuity gaps visible.",
  },
  {
    q: "What happens when an evidence artifact expires?",
    a: "VRAP marks expired certificates or reports as stale automatically so reviewers can request updated proof rather than silently failing the vendor.",
  },
  {
    q: "Can vendors see internal reviewer notes?",
    a: "No. Vendor representatives only see their assigned assessment, requested clarifications, and remediation actions.",
  },
  {
    q: "How are exceptions governed?",
    a: "Any temporary policy exception requires a documented business justification, compensating controls, an expiry date, and explicit approver sign off.",
  },
  {
    q: "Is this environment using live production data?",
    a: "No. This portal runs on seeded demonstration records designed to showcase the complete third party risk lifecycle.",
  },
];

export default async function LoginPage() {
  const existing = await getSessionUser();
  if (existing) redirect("/");

  const allUsers = await db.select().from(users);

  async function login(formData: FormData) {
    "use server";
    const uid = parseInt(String(formData.get("userId") ?? ""), 10);
    if (Number.isFinite(uid)) {
      await clearSession();
      await setSession(uid);
    }
    redirect("/");
  }

  return (
    <div className="min-h-screen bg-[#000000] text-zinc-100">
      {/* Floating Header (B7) */}
      <header className="fixed left-1/2 top-4 z-50 w-fit max-w-[calc(100vw-24px)] -translate-x-1/2">
        <nav
          aria-label="Landing navigation"
          className="flex items-center gap-4 rounded-2xl border border-white/10 bg-[#181818]/85 px-4 py-2 backdrop-blur-xl"
        >
          <a href="#top" className="flex items-center gap-2 rounded-lg py-1">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-teal-400/15 text-teal-300">
              <ShieldCheck size={16} weight="duotone" />
            </span>
            <span className="title-4 font-semibold text-zinc-100">VRAP</span>
          </a>
          <span className="hidden h-4 w-px bg-white/10 sm:block" aria-hidden="true" />
          <div className="hidden items-center gap-3 sm:flex">
            <a href="#how-it-works" className="caption-4 text-zinc-400 transition-colors duration-300 hover:text-zinc-100">
              How it works
            </a>
            <a href="#faq" className="caption-4 text-zinc-400 transition-colors duration-300 hover:text-zinc-100">
              FAQ
            </a>
          </div>
          <a href="#signin-panel" className="btn btn-primary button-xsm !px-3 !py-1.5">
            Sign in
          </a>
        </nav>
      </header>

      <main id="main-content">
        {/* Hero + Immediate Persona Sign In */}
        <section id="top" className="mx-auto max-w-6xl px-4 pb-20 pt-28 sm:px-8 sm:pt-36">
          <div className="grid items-start gap-12 lg:grid-cols-[1.2fr_0.9fr]">
            <div>
              <div className="caption-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#181818] px-3 py-1 text-teal-300">
                <ShieldCheck size={14} weight="fill" />
                Vendor Risk Assessment Portal
              </div>

              <h1 className="heading-1 hero-text-gradient mt-6 max-w-[680px]">
                Traceable third party
                <br />
                risk assessment, built
                <br />
                for human decisions.
              </h1>

              <p className="body-3 mt-6 max-w-[680px] text-zinc-400">
                Connect vendor intake, tailored questionnaires, evidence freshness, explainable
                scoring, and resilience readiness directly to the business services each supplier
                supports.
              </p>

              <ul className="mt-8 space-y-3">
                {[
                  "Explainable inherent to residual risk scoring",
                  "Evidence expiry tracked automatically without silent failures",
                  "Operational resilience readiness separated from cyber risk",
                ].map((item) => (
                  <li key={item} className="body-5 flex items-center gap-3 text-zinc-300">
                    <CheckCircle size={18} weight="fill" className="shrink-0 text-teal-400" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {/* Sign In Panel */}
            <div id="signin-panel" className="card p-6 sm:p-8">
              <h2 className="heading-5 text-zinc-100">Sign in to workspace</h2>
              <p className="body-6 mt-2 text-zinc-400">
                Pick a seeded demonstration persona to explore the role based workflow.
              </p>

              <form action={login} className="mt-6 space-y-3">
                {allUsers.map((u) => (
                  <label
                    key={u.id}
                    className="group flex cursor-pointer items-center gap-3 rounded-xl border border-white/8 bg-[#1f1f1f] px-4 py-3 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-teal-400/40 hover:bg-[#272727] has-checked:border-teal-400/60 has-checked:bg-[#272727]"
                  >
                    <input
                      type="radio"
                      name="userId"
                      value={u.id}
                      defaultChecked={u.role === "admin"}
                      className="h-4 w-4 accent-teal-400"
                    />
                    <div className="caption-3 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#313131] text-zinc-100">
                      {u.name
                        .split(" ")
                        .map((p) => p[0])
                        .slice(0, 2)
                        .join("")}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="body-5 truncate text-zinc-100">{u.name}</div>
                      <div className="caption-5 text-zinc-400">{ROLE_LABELS[u.role] ?? u.role}</div>
                    </div>
                    <ArrowRight
                      size={16}
                      weight="bold"
                      className="shrink-0 text-zinc-500 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1 group-has-checked:text-teal-300"
                    />
                  </label>
                ))}

                <button type="submit" className="btn btn-primary button-md mt-4 w-full">
                  Continue to workspace
                  <ArrowRight size={16} weight="bold" />
                </button>
              </form>

              <p className="caption-5 mt-6 text-zinc-500">
                Roles included: administrator, reviewer, approver, and vendor representative.
              </p>
            </div>
          </div>
        </section>

        {/* Mandatory Tagline Reveal Section (B11) */}
        <section className="border-y border-white/8 bg-[#181818]/40 py-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-8">
            <div className="caption-4 mb-4 uppercase tracking-widest text-teal-400">
              Audit ready governance
            </div>
            <TaglineReveal text="Every supplier decision deserves clear evidence, explainable scoring, and human accountability from intake to reassessment." />
          </div>
        </section>

        {/* Benefits */}
        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-8">
          <Reveal>
            <div className="mb-10 max-w-[680px]">
              <div className="caption-4 uppercase tracking-widest text-teal-400">Why VRAP</div>
              <h2 className="heading-3 mt-2 text-zinc-100">
                Built for defensible third party risk reviews
              </h2>
            </div>
          </Reveal>

          <div className="grid gap-6 md:grid-cols-3">
            {BENEFITS.map((b, i) => {
              const Icon = b.icon;
              return (
                <Reveal key={b.title} delayMs={i * 80}>
                  <article className="card card-hover h-full p-6">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#272727] text-teal-300">
                      <Icon size={20} weight="duotone" />
                    </div>
                    <h3 className="title-2 mt-5 text-zinc-100">{b.title}</h3>
                    <p className="body-6 mt-2 text-zinc-400">{b.description}</p>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="mx-auto max-w-6xl px-4 pb-20 sm:px-8">
          <Reveal>
            <div className="card p-6 sm:p-10">
              <div className="max-w-[680px]">
                <div className="caption-4 uppercase tracking-widest text-teal-400">Workflow</div>
                <h2 className="heading-4 mt-2 text-zinc-100">Three steps from intake to sign off</h2>
              </div>

              <div className="mt-8 grid gap-6 md:grid-cols-3">
                {STEPS.map((s) => (
                  <div key={s.step} className="rounded-xl border border-white/8 bg-[#1f1f1f] p-6">
                    <span className="caption-3 font-mono text-teal-400">{s.step}</span>
                    <h3 className="title-3 mt-3 text-zinc-100">{s.title}</h3>
                    <p className="body-6 mt-2 text-zinc-400">{s.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-6xl px-4 pb-24 sm:px-8">
          <Reveal>
            <div className="mb-8 max-w-[680px]">
              <div className="caption-4 uppercase tracking-widest text-teal-400">Questions</div>
              <h2 className="heading-4 mt-2 text-zinc-100">Frequently asked questions</h2>
            </div>
          </Reveal>

          <div className="grid gap-4 md:grid-cols-2">
            {FAQS.map((item, idx) => (
              <Reveal key={item.q} delayMs={(idx % 2) * 80}>
                <div className="card h-full p-6">
                  <h3 className="title-3 text-zinc-100">{item.q}</h3>
                  <p className="body-6 mt-2 text-zinc-400">{item.a}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-white/8 bg-[#000000] py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-8">
          <p className="caption-5 text-zinc-500">
            Academic prototype using demonstration data. All approval decisions remain with human reviewers.
          </p>
          <div className="flex items-center gap-4">
            <a href="#signin-panel" className="caption-4 text-zinc-400 transition-colors hover:text-zinc-100">
              Sign in
            </a>
            <span className="caption-5 text-zinc-600">Privacy &amp; Terms</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
