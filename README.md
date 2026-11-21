# VRAP — Vendor Risk Assessment Portal (prototype)

A web-based prototype for a traceable, risk-based third-party assessment lifecycle:
vendor intake → service/dependency mapping → tailored questionnaires → evidence review →
explainable scoring → resilience readiness (kept separate) → findings/actions/exceptions →
human approval → scheduled & event-triggered reassessment.

## Run locally

```bash
npm install          # one time
# create .env with DATABASE_URL
#   e.g.  DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/app_db

npx drizzle-kit push --force        # create tables
npx tsx src/db/seed.ts              # load fictional demo data (wipes & re-seeds)
npm run dev                          # http://localhost:3000
```

## Demo logins (persona picker on the sign-in page)

| Persona | Role | Can do |
|---|---|---|
| Sofia Raman | Administrator | Everything |
| Priya Nair | Reviewer | Verify/reject evidence, rationale, findings, send for decision |
| Arjun Rao | Approver | Approve / conditionally approve / hold, decide exceptions |
| Maya Chen (Nimbus) | Vendor rep | Only Nimbus's own assessment: answers + evidence registration |

## Suggested demo path (mid-semester walkthrough)

1. **Dashboard** — portfolio KPIs, tier distribution, evidence freshness donut, resilience watch.
2. **Vendor register → Nimbus Cloud Hosting** — inherent breakdown, portal/payments dependency (90% concentration warning), evidence register (verify / stale / clarification states), resilience gap.
3. **Assessments → Nimbus v2 (in review)** — explainable scoring panel, questionnaire with linked evidence, reviewer workspace.
4. **Sign in as Approver** → record a conditional approval on **PayZen v1** (decision pending).
5. **Sign in as Vendor rep (Maya)** → vendor-side view; answer/update responses for Nimbus.
6. **Business services** — dependency map & single-point warnings.
7. **Reports → portfolio summary → open a per-vendor printable summary.**
8. **Project status** page — module-by-module implementation status for the review.

## Scoring (decision aid, configurable)

- Inherent = 30% service criticality + 25% data sensitivity + 20% system access + 15% dependency/concentration + 10% geographic exposure.
- Control effectiveness = weighted questionnaire answers (yes/partial/no).
- Residual view = inherent × (1 − 0.65 × CE). Confidence = evidence completeness & freshness (expired items lower confidence, never auto-fail a control).
- Resilience readiness reported separately (plan 50% · exercise 40% · recency 10%).

No score alone approves a supplier. All decisions are human, recorded, and auditable.

## Not yet implemented (by design at this stage)

User evaluation sessions, AI-governance & DPDP privacy modules, integrations with
procurement/identity/ticketing systems, multi-tenant production hardening, and threat-intel feeds.
