"use client";

import { useState } from "react";
import { ArrowRight, KeyRound, Mail } from "lucide-react";

const DEMO_PERSONAS = [
  { label: "Admin", name: "Dhanraj Rana", email: "dhanraj.rana@demo.vrap", pass: "admin123" },
  { label: "Reviewer", name: "Raj Jadav", email: "raj.jadav@demo.vrap", pass: "reviewer123" },
  { label: "Approver", name: "Chaitanya Nagre", email: "chaitanya.nagre@demo.vrap", pass: "approver123" },
  { label: "Vendor", name: "Jenil Dalal", email: "jenil.dalal@demo.vrap", pass: "vendor123" },
  { label: "Auditor", name: "Elena Rossi", email: "elena.rossi@demo.vrap", pass: "auditor123" },
];

export function LoginForm({ loginAction }: { loginAction: (formData: FormData) => Promise<void> }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  const pickPersona = (p: (typeof DEMO_PERSONAS)[number]) => {
    setEmail(p.email);
    setPassword(p.pass);
    setSelected(p.label);
  };

  return (
    <div className="space-y-5">
      <div>
        <div className="mb-2 text-[12.5px] font-medium uppercase tracking-wider text-zinc-500">
          Quick fill demo persona
        </div>
        <div className="flex flex-wrap gap-1.5">
          {DEMO_PERSONAS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => pickPersona(p)}
              className={`rounded-lg border px-2.5 py-1.5 text-[13px] font-medium transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                selected === p.label
                  ? "border-blue-300/40 bg-blue-400/20 text-blue-50"
                  : "border-blue-200/15 bg-blue-950/35 text-slate-300 hover:border-blue-200/30 hover:text-white"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      <form action={loginAction} className="space-y-4">
        <div>
          <label htmlFor="email" className="mb-1.5 block text-[12.5px] font-medium uppercase tracking-[0.14em] text-zinc-500">
            Email / user ID
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" strokeWidth={1.8} />
            <input
              id="email"
              name="email"
              type="email"
              required
              autoFocus
              autoComplete="username"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setSelected(null);
              }}
              placeholder="dhanraj.rana@demo.vrap"
              className="input !rounded-xl !py-2.5 !pl-10 !pr-3.5"
            />
          </div>
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-[12.5px] font-medium uppercase tracking-[0.14em] text-zinc-500">
            Password
          </label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" strokeWidth={1.8} />
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setSelected(null);
              }}
              placeholder="••••••••"
              className="input !rounded-xl !py-2.5 !pl-10 !pr-3.5"
            />
          </div>
        </div>

        <button type="submit" className="btn btn-primary w-full justify-center !py-2.5 text-[14.5px]">
          Sign in to workspace
          <ArrowRight className="h-4 w-4" strokeWidth={1.8} />
        </button>
      </form>
    </div>
  );
}
