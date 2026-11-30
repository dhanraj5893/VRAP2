<div align="center">

# VRAP
### Vendor Risk Assessment Portal

**A practical workspace for evidence-led third-party risk assessment and accountable human decisions.**

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149eca?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?logo=typescript)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Drizzle-4169e1?logo=postgresql)](https://www.postgresql.org/)
[![Status](https://img.shields.io/badge/status-prototype-orange)](#scope-and-disclaimer)

[Overview](#overview) · [Features](#features) · [Quick start](#quick-start) · [Demo access](#demo-accounts) · [Architecture](#architecture) · [Verification](#verification)

</div>

---

## Overview

VRAP is a web application prototype for managing a third-party/vendor risk lifecycle: intake, service dependency mapping, questionnaire responses, evidence tracking, risk review, resilience visibility, remediation and human approval. It is built with Next.js App Router, React, TypeScript, PostgreSQL and Drizzle ORM.

> **Prototype notice:** This project is intended for demonstration and evaluation with fictional seeded records. It is not a compliance certification or a production-ready security product. Risk scores support review; they do not make supplier decisions.

![VRAP assessment lifecycle](docs/assessment-lifecycle.svg)

## Features

- **Vendor register:** capture vendor profiles, inherent exposure factors, ownership and lifecycle status.
- **Service dependencies:** map vendors to business services and record dependency/concentration information.
- **Assessment workflow:** issue questionnaires, collect responses and review associated evidence.
- **Evidence freshness:** track evidence state and expiry; stale evidence should prompt human follow-up rather than being treated as an automatic control failure.
- **Explainable scoring:** view risk factors and control effectiveness inputs; resilience readiness is presented separately.
- **Governance workflow:** findings, remediation actions, exceptions and recorded approval decisions.
- **Role-based experience:** administrator, reviewer, approver and vendor representative roles are present in the seeded demo.
- **Reports and project status:** review portfolio/vendor summaries and the project roadmap.
- **Audit events:** capture key user and workflow actions in the application data model.

## Demo accounts

The sign-in form accepts the account email as the **user ID** and a password. Demo account passwords are stored as salted scrypt hashes in the database, not as plaintext. These credentials are public demonstration credentials only; never reuse them outside a local demo.

| Persona | User ID (email) | Password | Role | Scope |
|---|---|---|---|---|
| Dhanraj Rana | `dhanraj.rana@demo.vrap` | `admin123` | Administrator | Application-wide administrative access |
| Raj Jadav | `raj.jadav@demo.vrap` | `reviewer123` | Reviewer | Review workflow, evidence and findings |
| Chaitanya Nagre | `chaitanya.nagre@demo.vrap` | `approver123` | Approver | Assessment and exception decisions |
| Jenil Dalal (Nimbus) | `jenil.dalal@demo.vrap` | `vendor123` | Vendor representative | Nimbus Cloud Hosting only |
| Elena Rossi | `elena.rossi@demo.vrap` | `auditor123` | Auditor (read-only) | Read-only views; write actions are rejected server-side |

Seeding is destructive: the seed script clears and recreates demo data and resets these demo passwords. Do not run it against a database containing data you need to keep.

## Tech stack

- Next.js 16 and React 19
- TypeScript 5.9
- PostgreSQL with `pg` and Drizzle ORM / Drizzle Kit
- Tailwind CSS 4
- Recharts, Lucide and Phosphor icon packages

## Quick start

### Requirements

- Node.js compatible with the installed Next.js version (Node.js 20.9 or newer recommended)
- npm
- PostgreSQL accessible through `DATABASE_URL`

### Setup

```bash
git clone <repository-url>
cd VRAP2
npm install
cp .env.example .env
```

Edit `.env` and set `DATABASE_URL` to a PostgreSQL database you control. For example:

```dotenv
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/vrap
VRAP_SESSION_SECRET=replace-with-a-long-random-secret
```

Create the schema, seed fictional demo records, then start the development server:

```bash
npx drizzle-kit push
npx tsx src/db/seed.ts
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with one of the demo accounts above. The seed script wipes existing application tables before recreating the sample dataset.

### Available scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start Next.js development server |
| `npm run build` | Create a production build |
| `npm start` | Serve the production build (run `npm run build` first) |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript without emitting files |
| `npx drizzle-kit push` | Apply the current Drizzle schema to the configured database |
| `npx tsx src/db/seed.ts` | Destructively recreate demo data |

## Authentication and security notes

- Sign in requires both email/user ID and password; selecting a user from a list is not authentication.
- Password verification uses Node.js `scrypt` and timing-safe hash comparison. Seed credentials are demo-only.
- Sessions are signed and stored in an HTTP-only cookie. Configure a strong, private `VRAP_SESSION_SECRET` for any shared deployment.
- The current account schema does not implement a full account-administration or password-reset workflow. Do not treat seeded demo access as production identity management.
- Use a private local database for testing. Do not put real vendor, customer or personal data into this prototype.

## Risk model (decision support)

The project presents a configurable-style assessment model based on vendor inherent exposure and questionnaire/control effectiveness. Risk outputs should be inspected alongside their underlying inputs and evidence. Resilience readiness is kept distinct from cyber/control scoring so continuity gaps remain visible. A human reviewer/approver remains responsible for any decision; scores are not certifications or automatic approvals.

## Architecture

```text
Browser
  └── Next.js App Router (pages, server actions, API routes)
        ├── src/lib/auth.ts       signed session + role helpers
        ├── src/lib/scoring.ts    assessment scoring utilities
        ├── src/app/actions.ts    application mutations and workflow actions
        └── src/db/               Drizzle schema, PostgreSQL connection and seed data
```

Primary application areas include the dashboard, vendors, assessments, business services, actions, exceptions, reports and roadmap. The database schema is defined in `src/db/schema.ts`; demo records are created by `src/db/seed.ts`.

## Verification

Run the repository checks locally:

```bash
npm run lint
npm run typecheck
npm run build
```

The commands above are the project's available static/build checks. In the current checkout, lint, typecheck and production build all pass; the build was run with `DATABASE_URL` set. `npm audit` reports no known package vulnerabilities. A password hash/verification smoke test also passes. These checks do not prove that runtime database interactions work: a reachable PostgreSQL server was not available in this environment, so the schema push, demo seed, browser sign-in, session behavior and role-by-role end-to-end flows still need to be exercised with a real configured database before any use beyond a demo.

## Deployment

A deployment requires a persistent PostgreSQL database, valid `DATABASE_URL`, and a strong `VRAP_SESSION_SECRET`. Apply the schema with `npx drizzle-kit push` and seed only a disposable demo database. The repository does not currently provide production hardening, a formal migration/release process, or durable identity-management operations; evaluate those requirements before making a deployment public.

## Scope and disclaimer

This is an evolving academic/demo prototype. Integrations, full identity provider/SSO support, multi-tenant isolation, comprehensive production monitoring and operational security controls are outside the currently documented scope. Framework references and assessment outputs are informational and do not establish legal or regulatory compliance. Use qualified professionals for real risk and compliance decisions.

## Contributing

Changes should preserve the project's core principles: evidence traceability, least privilege, transparent scoring and human accountability. Before submitting changes, run lint, typecheck and build, and describe any database/schema changes and their migration implications.

## License

No license file is currently present in this repository. Unless a license is added by the project owner, all rights remain reserved and reuse/redistribution permissions are not specified.
