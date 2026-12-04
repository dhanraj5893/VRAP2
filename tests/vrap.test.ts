import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Use an isolated temporary PGlite directory for each test run
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "vrap-test-"));
process.env.PGLITE_DATA_DIR = tmpDir;
process.env.VRAP_SKIP_AUTOSEED = "1";
process.env.VRAP_SESSION_SECRET = "test-secret-key-for-vrap-tdd-suite";

import {
  inherentRisk,
  controlEffectiveness,
  residualRisk,
  confidenceScore,
  resilienceReadiness,
  dependencyFactor,
  tierOf,
  DEFAULT_SCORING_PARAMS,
} from "../src/lib/scoring";
import { hashPassword, verifyPassword, isStrongEnough, DUMMY_HASH } from "../src/lib/password";
import { isStandardApplicable } from "../src/lib/standards";
import { effectiveEvidenceStatus } from "../src/lib/utils";
import { db, ensureDb } from "../src/db";
import { seedData } from "../src/db/seed";
import { hydrateEphemeralVendor } from "../src/lib/ephemeral-vendor";
import {
  vendors,
  businessServices,
  vendorServices,
  resilienceRecords,
  assessments,
  standards,
  vendorCompliance,
  evidence,
  findings,
  actions,
  exceptions,
  incidents,
  subProcessors,
  reassessmentTriggers,
  auditReports,
  users,
} from "../src/db/schema";
import { eq } from "drizzle-orm";

describe("VRAP Scoring Engine", () => {
  it("computes inherent risk deterministically and respects tier thresholds", () => {
    const low = inherentRisk({
      serviceCriticality: 1,
      dataSensitivity: 1,
      systemAccess: 1,
      geographicExposure: 1,
      dependencyValue: 20,
      dependencyLabel: "No mapped business services",
    });
    assert.equal(low.score, 20);
    assert.equal(low.tier, "low");

    const critical = inherentRisk({
      serviceCriticality: 5,
      dataSensitivity: 5,
      systemAccess: 5,
      geographicExposure: 5,
      dependencyValue: 100,
      dependencyLabel: "Primary provider (100%)",
    });
    assert.equal(critical.score, 100);
    assert.equal(critical.tier, "critical");
  });

  it("derives dependency factor from primary/partial/backup mappings", () => {
    assert.equal(dependencyFactor([]).value, 20);
    assert.equal(dependencyFactor([{ dependencyLevel: "backup", concentration: 10 }]).value, 40);
    assert.equal(dependencyFactor([{ dependencyLevel: "partial", concentration: 50 }]).value, 60);
    assert.equal(dependencyFactor([{ dependencyLevel: "primary", concentration: 60 }]).value, 85);
    assert.equal(dependencyFactor([{ dependencyLevel: "primary", concentration: 85 }]).value, 100);
  });

  it("caps residual risk mitigation and keeps resilience separate", () => {
    const eff = controlEffectiveness([
      { questionWeight: 2, response: "yes", evidenceRequired: false, evidenceStatus: null },
      { questionWeight: 2, response: "partial", evidenceRequired: false, evidenceStatus: null },
    ]);
    assert.equal(eff.score, 75);

    const res = residualRisk(80, 100, DEFAULT_SCORING_PARAMS);
    // 80 * (1 - 0.65 * 1) = 28
    assert.equal(res, 28);
    assert.equal(tierOf(res!), "low");

    const rReadiness = resilienceReadiness({
      continuityPlanStatus: "tested",
      exerciseOutcome: "passed",
      lastExerciseAt: new Date(),
    });
    assert.equal(rReadiness.score, 100);
    assert.equal(rReadiness.status, "ready");
  });

  it("lowers confidence for expired evidence without failing controls", () => {
    const past = new Date(Date.now() - 86400000);
    const future = new Date(Date.now() + 86400000 * 30);
    assert.equal(effectiveEvidenceStatus("verified", past), "stale");
    assert.equal(effectiveEvidenceStatus("verified", future), "verified");

    const conf = confidenceScore([
      { questionWeight: 1, response: "yes", evidenceRequired: true, evidenceStatus: "verified" },
      { questionWeight: 1, response: "yes", evidenceRequired: true, evidenceStatus: "stale" },
    ]);
    assert.equal(conf.score, 70); // (100 + 40) / 2
  });
});

describe("VRAP Auth & Password Hashing", () => {
  it("hashes and verifies passwords with per-user salts", () => {
    const h1 = hashPassword("admin123");
    const h2 = hashPassword("admin123");
    assert.notEqual(h1, h2);
    assert.equal(verifyPassword("admin123", h1), true);
    assert.equal(verifyPassword("wrong", h1), false);
    assert.equal(verifyPassword("anything", DUMMY_HASH), false);
    assert.equal(isStrongEnough("12345"), false);
    assert.equal(isStrongEnough("123456"), true);
  });
});

describe("VRAP Database & End-to-End Vendor Lifecycle", () => {
  before(async () => {
    await ensureDb();
    await seedData(db);
  });

  after(async () => {
    const client = (db as unknown as { __client?: { close?: () => Promise<void> } }).__client;
    if (client?.close) await client.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it("seeds 8 vendors, 5 users, and 14 standards", async () => {
    const allVendors = await db.select().from(vendors);
    const allUsers = await db.select().from(users);
    const allStds = await db.select().from(standards);
    assert.equal(allVendors.length, 8);
    assert.equal(allUsers.length, 5);
    assert.equal(allStds.length, 14);
  });

  it("registers a new vendor with service mapping, resilience, compliance, and initial assessment", async () => {
    const [v] = await db
      .insert(vendors)
      .values({
        name: "Acme Quantum Cloud",
        category: "Cloud hosting / IaaS",
        status: "intake",
        country: "India",
        ownerName: "Dhanraj Rana",
        serviceCriticality: 4,
        dataSensitivity: 5,
        systemAccess: 4,
        geographicExposure: 2,
        personalDataFlag: true,
        aiUseFlag: false,
      })
      .returning();

    assert.ok(v.id > 0);

    await db.insert(resilienceRecords).values({ vendorId: v.id }).onConflictDoNothing();

    const stds = await db.select().from(standards).where(eq(standards.active, true));
    for (const s of stds) {
      const applicable = isStandardApplicable(s.applicability, v);
      await db.insert(vendorCompliance).values({
        vendorId: v.id,
        standardId: s.id,
        status: applicable ? "not_assessed" : "na",
      });
    }

    const found = await db.query.vendors.findFirst({ where: eq(vendors.id, v.id) });
    assert.ok(found, "Newly registered vendor must be queryable by ID immediately");
    assert.equal(found.name, "Acme Quantum Cloud");

    const compRows = await db.select().from(vendorCompliance).where(eq(vendorCompliance.vendorId, v.id));
    assert.equal(compRows.length, stds.length);
  });

  it("supports findings, actions, exceptions, incidents, sub-processors, triggers, and reports", async () => {
    const [v] = await db.select().from(vendors).limit(1);
    const [f] = await db.insert(findings).values({ vendorId: v.id, title: "Test finding", severity: "high", status: "open" }).returning();
    const [a] = await db.insert(actions).values({ vendorId: v.id, findingId: f.id, title: "Fix TLS", ownerName: "Raj", status: "open" }).returning();
    const [ex] = await db.insert(exceptions).values({ vendorId: v.id, title: "Temp waiver", rationale: "Migrating", status: "proposed", expiresAt: new Date(Date.now() + 86400000 * 30) }).returning();
    const [inc] = await db.insert(incidents).values({ vendorId: v.id, title: "API outage", severity: "medium", status: "open", occurredAt: new Date() }).returning();
    const [sp] = await db.insert(subProcessors).values({ vendorId: v.id, name: "AWS Mumbai", country: "India", dpaStatus: "signed" }).returning();
    const [trg] = await db.insert(reassessmentTriggers).values({ vendorId: v.id, triggerType: "incident", reason: "Outage review", status: "open" }).returning();
    const [rep] = await db.insert(auditReports).values({ reportType: "portfolio", title: "TDD Snapshot", generatedById: 1, generatedByName: "Dhanraj Rana", snapshot: JSON.stringify({ ok: true }) }).returning();

    assert.ok(f.id && a.id && ex.id && inc.id && sp.id && trg.id && rep.id);
  });

  it("hydrates an ephemeral vendor across cold serverless containers without 404", async () => {
    const [svc] = await db.select().from(businessServices).limit(1);
    assert.ok(svc, "Seeded business service must exist");
    const ok = await hydrateEphemeralVendor({
      id: 9999,
      name: "Cold Start Vendor",
      category: "Cloud hosting / IaaS",
      country: "India",
      ownerName: "Dhanraj Rana",
      contactName: "Test Contact",
      contactEmail: "test@coldstart.example",
      serviceCriticality: 4,
      dataSensitivity: 4,
      systemAccess: 3,
      geographicExposure: 2,
      personalDataFlag: true,
      aiUseFlag: false,
      notes: "Hydrated on cold lambda",
      startAssessment: true,
      services: [{ serviceId: svc.id, dependencyLevel: "primary", concentration: 80 }],
    });
    assert.equal(ok, true);

    const hydrated = await db.query.vendors.findFirst({ where: eq(vendors.id, 9999) });
    assert.ok(hydrated);
    assert.equal(hydrated.name, "Cold Start Vendor");

    const vAssessments = await db.select().from(assessments).where(eq(assessments.vendorId, 9999));
    assert.equal(vAssessments.length, 1);
    assert.equal(vAssessments[0].status, "issued");
  });
});
