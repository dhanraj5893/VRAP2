import "server-only";
import { db } from "@/db";
import {
  actions,
  answers,
  assessments,
  auditEvents,
  businessServices,
  evidence,
  exceptions,
  findings,
  questions,
  resilienceRecords,
  users,
  vendorServices,
  vendors,
} from "@/db/schema";
import { desc, eq, asc, inArray } from "drizzle-orm";
import {
  controlEffectiveness,
  confidenceScore,
  dependencyFactor,
  inherentRisk,
  residualRisk,
  resilienceReadiness,
  type AnswerLike,
} from "@/lib/scoring";
import { effectiveEvidenceStatus } from "@/lib/utils";

export type VendorRow = typeof vendors.$inferSelect;
export type AssessmentRow = typeof assessments.$inferSelect;
export type EvidenceRow = typeof evidence.$inferSelect;

/* ------------------------------- vendors --------------------------------- */

export async function listVendorSummaries() {
  const allVendors = await db.select().from(vendors).orderBy(asc(vendors.name));
  const allAssessments = await db.select().from(assessments);
  const allVs = await db.select().from(vendorServices);
  const allRes = await db.select().from(resilienceRecords);
  const allEvidence = await db.select().from(evidence);
  const allActions = await db.select().from(actions);

  return allVendors.map((v) => {
    const deps = allVs.filter((x) => x.vendorId === v.id);
    const vAssess = allAssessments
      .filter((a) => a.vendorId === v.id)
      .sort((a, b) => b.version - a.version);
    const latest = vAssess[0] ?? null;
    const vEvidence = allEvidence.filter((e) => e.vendorId === v.id);
    const rec = allRes.find((r) => r.vendorId === v.id) ?? null;
    const openActions = allActions.filter(
      (a) => a.vendorId === v.id && a.status !== "done",
    );
    const depFactor = dependencyFactor(deps);
    const inh = inherentRisk({
      serviceCriticality: v.serviceCriticality,
      dataSensitivity: v.dataSensitivity,
      systemAccess: v.systemAccess,
      geographicExposure: v.geographicExposure,
      dependencyValue: depFactor.value,
      dependencyLabel: depFactor.label,
    });
    const res = resilienceReadiness(rec);
    const attentionEvidence = vEvidence.filter((e) => {
      const st = effectiveEvidenceStatus(e.status, e.validUntil);
      return st === "stale" || st === "missing" || st === "rejected" || st === "clarification_requested";
    }).length;
    return {
      vendor: v,
      deps,
      latestAssessment: latest,
      inherent: inh,
      resilience: res,
      evidenceAttention: attentionEvidence,
      openActions: openActions.length,
    };
  });
}

export async function getVendorBundle(vendorId: number) {
  const vendor = await db.query.vendors.findFirst({ where: eq(vendors.id, vendorId) });
  if (!vendor) return null;

  const deps = await db
    .select({ vs: vendorServices, service: businessServices })
    .from(vendorServices)
    .innerJoin(businessServices, eq(vendorServices.serviceId, businessServices.id))
    .where(eq(vendorServices.vendorId, vendorId));

  const vendorAssessments = await db
    .select()
    .from(assessments)
    .where(eq(assessments.vendorId, vendorId))
    .orderBy(desc(assessments.version));

  const vendorEvidence = await db
    .select()
    .from(evidence)
    .where(eq(evidence.vendorId, vendorId))
    .orderBy(desc(evidence.uploadedAt));

  const rec = await db.query.resilienceRecords.findFirst({
    where: eq(resilienceRecords.vendorId, vendorId),
  });

  const vendorFindings = await db
    .select()
    .from(findings)
    .where(eq(findings.vendorId, vendorId))
    .orderBy(desc(findings.createdAt));

  const vendorActions = await db
    .select()
    .from(actions)
    .where(eq(actions.vendorId, vendorId))
    .orderBy(asc(actions.dueAt));

  const vendorExceptions = await db
    .select()
    .from(exceptions)
    .where(eq(exceptions.vendorId, vendorId))
    .orderBy(desc(exceptions.createdAt));

  const trail = await db
    .select()
    .from(auditEvents)
    .where(eq(auditEvents.entityId, vendorId))
    .orderBy(desc(auditEvents.createdAt))
    .limit(30);

  const vendorTrail = trail.filter((t) => t.entityType === "vendor" || t.entityType === "assessment" && false);

  const depFactor = dependencyFactor(deps.map((d) => d.vs));
  const inh = inherentRisk({
    serviceCriticality: vendor.serviceCriticality,
    dataSensitivity: vendor.dataSensitivity,
    systemAccess: vendor.systemAccess,
    geographicExposure: vendor.geographicExposure,
    dependencyValue: depFactor.value,
    dependencyLabel: depFactor.label,
  });
  const resScore = resilienceReadiness(rec ?? null);

  return {
    vendor,
    deps,
    assessments: vendorAssessments,
    evidence: vendorEvidence,
    resilience: rec ?? null,
    resilienceScore: resScore,
    findings: vendorFindings,
    actions: vendorActions,
    exceptions: vendorExceptions,
    trail: vendorTrail,
    inherent: inh,
  };
}

/* ----------------------------- assessments ------------------------------- */

export async function getAssessmentBundle(assessmentId: number) {
  const assessment = await db.query.assessments.findFirst({
    where: eq(assessments.id, assessmentId),
  });
  if (!assessment) return null;
  const vendor = await db.query.vendors.findFirst({ where: eq(vendors.id, assessment.vendorId) });
  if (!vendor) return null;

  const qs = await db
    .select()
    .from(questions)
    .where(eq(questions.templateId, assessment.templateId))
    .orderBy(asc(questions.position));

  const ans = await db
    .select()
    .from(answers)
    .where(eq(answers.assessmentId, assessmentId));

  const vendorEvidence = await db
    .select()
    .from(evidence)
    .where(eq(evidence.vendorId, vendor.id))
    .orderBy(desc(evidence.uploadedAt));

  const deps = await db
    .select({ vs: vendorServices, service: businessServices })
    .from(vendorServices)
    .innerJoin(businessServices, eq(vendorServices.serviceId, businessServices.id))
    .where(eq(vendorServices.vendorId, vendor.id));

  const rec = await db.query.resilienceRecords.findFirst({
    where: eq(resilienceRecords.vendorId, vendor.id),
  });

  const reviewer = assessment.reviewerId
    ? await db.query.users.findFirst({ where: eq(users.id, assessment.reviewerId) })
    : null;
  const decider = assessment.decidedById
    ? await db.query.users.findFirst({ where: eq(users.id, assessment.decidedById) })
    : null;

  // Build answer-like rows for scoring with effective evidence status
  const rows: AnswerLike[] = qs.map((q) => {
    const a = ans.find((x) => x.questionId === q.id);
    const ev = a?.evidenceId ? vendorEvidence.find((e) => e.id === a.evidenceId) : null;
    return {
      response: a?.response ?? null,
      questionWeight: q.weight,
      evidenceRequired: q.evidenceRequired,
      evidenceStatus: ev ? effectiveEvidenceStatus(ev.status, ev.validUntil) : "missing",
    };
  });

  const ce = controlEffectiveness(rows);
  const conf = confidenceScore(rows);
  const depFactor = dependencyFactor(deps.map((d) => d.vs));
  const inh = inherentRisk({
    serviceCriticality: vendor.serviceCriticality,
    dataSensitivity: vendor.dataSensitivity,
    systemAccess: vendor.systemAccess,
    geographicExposure: vendor.geographicExposure,
    dependencyValue: depFactor.value,
    dependencyLabel: depFactor.label,
  });
  const residual = residualRisk(inh.score, ce.score);
  const resScore = resilienceReadiness(rec ?? null);

  // Group questions by domain
  const domains = new Map<string, { q: typeof questions.$inferSelect; a: (typeof ans)[number] | undefined }[]>();
  for (const q of qs) {
    const list = domains.get(q.domain) ?? [];
    list.push({ q, a: ans.find((x) => x.questionId === q.id) });
    domains.set(q.domain, list);
  }

  const trail = await db
    .select()
    .from(auditEvents)
    .where(eq(auditEvents.entityId, assessmentId))
    .orderBy(desc(auditEvents.createdAt))
    .limit(20);

  return {
    assessment,
    vendor,
    deps,
    domains,
    evidence: vendorEvidence,
    resilience: rec ?? null,
    resilienceScore: resScore,
    reviewer,
    decider,
    scores: { inherent: inh, control: ce, confidence: conf, residual },
    trail: trail.filter((t) => t.entityType === "assessment"),
  };
}

/* ------------------------------ dashboards -------------------------------- */

export async function listEvidenceWithVendors() {
  const rows = await db
    .select({ ev: evidence, vendorName: vendors.name })
    .from(evidence)
    .innerJoin(vendors, eq(evidence.vendorId, vendors.id))
    .orderBy(desc(evidence.uploadedAt));
  return rows;
}

export async function listActionsWithVendors() {
  return db
    .select({ action: actions, vendorName: vendors.name })
    .from(actions)
    .innerJoin(vendors, eq(actions.vendorId, vendors.id))
    .orderBy(asc(actions.dueAt));
}

export async function listExceptionsWithVendors() {
  return db
    .select({ exception: exceptions, vendorName: vendors.name })
    .from(exceptions)
    .innerJoin(vendors, eq(exceptions.vendorId, vendors.id))
    .orderBy(desc(exceptions.createdAt));
}

export async function listFindingsWithVendors() {
  return db
    .select({ finding: findings, vendorName: vendors.name })
    .from(findings)
    .innerJoin(vendors, eq(findings.vendorId, vendors.id))
    .orderBy(desc(findings.createdAt));
}

export async function listServicesWithDeps() {
  const services = await db.select().from(businessServices).orderBy(asc(businessServices.name));
  const deps = await db
    .select({ vs: vendorServices, vendorName: vendors.name, vendorStatus: vendors.status })
    .from(vendorServices)
    .innerJoin(vendors, eq(vendorServices.vendorId, vendors.id));
  return services.map((s) => ({ service: s, deps: deps.filter((d) => d.vs.serviceId === s.id) }));
}
