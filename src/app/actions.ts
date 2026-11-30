"use server";

import { db } from "@/db";
import {
  actions,
  answers,
  assessments,
  auditEvents,
  evidence,
  exceptions,
  findings,
  questions,
  resilienceRecords,
  users,
  vendorServices,
  vendors,
} from "@/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { can, clearSession, getSessionUser, setSession } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";

/* -------------------------------- helpers --------------------------------- */

async function audit(
  entityType: string,
  entityId: number,
  action: string,
  detail: string,
  actorId?: number | null,
) {
  let actorName = "System";
  if (actorId) {
    const u = await db.query.users.findFirst({ where: eq(users.id, actorId) });
    if (u) actorName = u.name;
  }
  await db.insert(auditEvents).values({ actorId: actorId ?? null, actorName, entityType, entityId, action, detail });
}

async function mustUser() {
  const u = await getSessionUser();
  if (!u) throw new Error("Not signed in");
  if (u.role === "auditor") throw new Error("Auditor access is read-only");
  return u;
}

function str(form: FormData, key: string): string {
  return String(form.get(key) ?? "").trim();
}
function intOrNull(v: string): number | null {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : null;
}
function dateOrNull(v: string): Date | null {
  if (!v) return null;
  const d = new Date(v + "T00:00:00");
  return Number.isNaN(d.getTime()) ? null : d;
}

/* --------------------------------- auth ----------------------------------- */

export async function loginAction(formData: FormData) {
  const email = str(formData, "email").toLowerCase();
  const password = String(formData.get("password") ?? "");
  const user = email ? await db.query.users.findFirst({ where: eq(users.email, email) }) : null;
  if (!user || !verifyPassword(password, user.passwordHash)) redirect("/login?error=invalid");
  await setSession(user.id);
  await audit("user", user.id, "Sign in", `${user.name} signed in with credentials.`, user.id);
  redirect("/");
}

export async function logoutAction() {
  await clearSession();
  redirect("/login");
}

/* ------------------------------ vendor intake ----------------------------- */

export async function createVendorAction(formData: FormData) {
  const user = await mustUser();
  if (!can(user, "intake")) throw new Error("Not permitted");

  const name = str(formData, "name");
  if (!name) throw new Error("Vendor name required");

  const [v] = await db
    .insert(vendors)
    .values({
      name,
      category: str(formData, "category") || "General",
      status: "intake",
      country: str(formData, "country"),
      ownerName: str(formData, "ownerName"),
      contactName: str(formData, "contactName"),
      contactEmail: str(formData, "contactEmail"),
      serviceCriticality: intOrNull(str(formData, "serviceCriticality")) ?? 3,
      dataSensitivity: intOrNull(str(formData, "dataSensitivity")) ?? 3,
      systemAccess: intOrNull(str(formData, "systemAccess")) ?? 3,
      geographicExposure: intOrNull(str(formData, "geographicExposure")) ?? 2,
      personalDataFlag: str(formData, "personalDataFlag") === "on",
      aiUseFlag: str(formData, "aiUseFlag") === "on",
      notes: str(formData, "notes"),
    })
    .returning();

  // service mappings: serviceIds (multi) + dependency level per service
  const serviceIds = formData.getAll("serviceIds").map((s) => intOrNull(String(s))).filter(Boolean) as number[];
  for (const sid of serviceIds) {
    await db.insert(vendorServices).values({
      vendorId: v.id,
      serviceId: sid,
      dependencyLevel: str(formData, `depLevel_${sid}`) || "partial",
      concentration: intOrNull(str(formData, `conc_${sid}`)),
    });
  }

  await db.insert(resilienceRecords).values({ vendorId: v.id }).onConflictDoNothing();
  await audit("vendor", v.id, "Vendor intake", `${v.name} registered in the vendor inventory.`, user.id);

  if (str(formData, "startAssessment") === "on") {
    await createAssessmentInternal(v.id, "Initial onboarding assessment", user.id);
  }

  revalidatePath("/vendors");
  redirect(`/vendors/${v.id}`);
}

async function createAssessmentInternal(vendorId: number, reason: string, actorId: number) {
  const { questionTemplates } = await import("@/db/schema");
  const template = await db.query.questionTemplates.findFirst({
    where: eq(questionTemplates.active, true),
  });
  if (!template) throw new Error("No active questionnaire template");

  const prev = await db
    .select()
    .from(assessments)
    .where(eq(assessments.vendorId, vendorId))
    .orderBy(desc(assessments.version))
    .limit(1);

  const [a] = await db
    .insert(assessments)
    .values({
      vendorId,
      templateId: template.id,
      version: (prev[0]?.version ?? 0) + 1,
      status: "issued",
      triggerReason: reason,
      issuedAt: new Date(),
      dueAt: new Date(Date.now() + 14 * 86400000),
    })
    .returning();

  await db
    .update(vendors)
    .set({ status: "assessment" })
    .where(eq(vendors.id, vendorId));

  await audit(
    "assessment",
    a.id,
    "Assessment issued",
    `Assessment v${a.version} issued to vendor #${vendorId}. Trigger: ${reason}. Template: ${template.name} v${template.version}.`,
    actorId,
  );
  return a;
}

export async function startAssessmentAction(formData: FormData) {
  const user = await mustUser();
  if (!can(user, "intake")) throw new Error("Not permitted");
  const vendorId = intOrNull(str(formData, "vendorId"));
  if (!vendorId) throw new Error("vendorId required");
  const reason = str(formData, "reason") || "Scheduled reassessment";
  await createAssessmentInternal(vendorId, reason, user.id);
  revalidatePath(`/vendors/${vendorId}`);
  revalidatePath("/assessments");
}

export async function addVendorServiceAction(formData: FormData) {
  const user = await mustUser();
  if (!can(user, "intake")) throw new Error("Not permitted");
  const vendorId = intOrNull(str(formData, "vendorId"));
  const serviceId = intOrNull(str(formData, "serviceId"));
  if (!vendorId || !serviceId) throw new Error("Missing ids");
  await db
    .insert(vendorServices)
    .values({
      vendorId,
      serviceId,
      dependencyLevel: str(formData, "dependencyLevel") || "partial",
      concentration: intOrNull(str(formData, "concentration")),
      notes: str(formData, "notes"),
    })
    .onConflictDoNothing();
  await audit("vendor", vendorId, "Service mapped", `Business service ${serviceId} linked.`, user.id);
  revalidatePath(`/vendors/${vendorId}`);
  revalidatePath("/services");
}

export async function removeVendorServiceAction(formData: FormData) {
  const user = await mustUser();
  if (!can(user, "intake")) throw new Error("Not permitted");
  const id = intOrNull(str(formData, "id"));
  const vendorId = intOrNull(str(formData, "vendorId"));
  if (!id || !vendorId) throw new Error("Missing ids");
  await db.delete(vendorServices).where(eq(vendorServices.id, id));
  await audit("vendor", vendorId, "Service unmapped", `Mapping ${id} removed.`, user.id);
  revalidatePath(`/vendors/${vendorId}`);
  revalidatePath("/services");
}

/* ------------------------- questionnaire & evidence ------------------------ */

export async function saveAnswerAction(formData: FormData) {
  const user = await mustUser();
  const assessmentId = intOrNull(str(formData, "assessmentId"));
  const questionId = intOrNull(str(formData, "questionId"));
  if (!assessmentId || !questionId) throw new Error("Missing ids");

  const a = await db.query.assessments.findFirst({ where: eq(assessments.id, assessmentId) });
  if (!a) throw new Error("Assessment not found");
  // vendor reps may only answer their own, open assessments
  if (user.role === "vendor") {
    if (user.vendorId !== a.vendorId) throw new Error("Not your assessment");
    if (!["issued", "draft"].includes(a.status)) throw new Error("Assessment is locked");
  } else if (!can(user, "review")) {
    throw new Error("Not permitted");
  }

  const response = str(formData, "response") || null;
  const evidenceId = intOrNull(str(formData, "evidenceId"));
  const existing = await db
    .select()
    .from(answers)
    .where(and(eq(answers.assessmentId, assessmentId), eq(answers.questionId, questionId)))
    .limit(1);

  const values = {
    response,
    comment: str(formData, "comment"),
    evidenceId,
    updatedAt: new Date(),
  };
  if (existing[0]) {
    await db.update(answers).set(values).where(eq(answers.id, existing[0].id));
  } else {
    await db.insert(answers).values({ assessmentId, questionId, ...values });
  }
  revalidatePath(`/assessments/${assessmentId}`);
}

export async function registerEvidenceAction(formData: FormData) {
  const user = await mustUser();
  const vendorId = intOrNull(str(formData, "vendorId"));
  const assessmentId = intOrNull(str(formData, "assessmentId"));
  const questionId = intOrNull(str(formData, "questionId"));
  if (!vendorId) throw new Error("vendorId required");
  if (user.role === "vendor" && user.vendorId !== vendorId) throw new Error("Not your vendor record");

  const [ev] = await db
    .insert(evidence)
    .values({
      vendorId,
      title: str(formData, "title") || "Untitled evidence",
      type: str(formData, "type") || "other",
      fileName: str(formData, "fileName"),
      owner: str(formData, "owner") || user.name,
      validUntil: dateOrNull(str(formData, "validUntil")),
      status: "submitted",
      uploadedById: user.id,
    })
    .returning();

  // optional: link directly to an answer
  if (assessmentId && questionId) {
    const existing = await db
      .select()
      .from(answers)
      .where(and(eq(answers.assessmentId, assessmentId), eq(answers.questionId, questionId)))
      .limit(1);
    if (existing[0]) {
      await db.update(answers).set({ evidenceId: ev.id, updatedAt: new Date() }).where(eq(answers.id, existing[0].id));
    } else {
      await db.insert(answers).values({ assessmentId, questionId, evidenceId: ev.id, updatedAt: new Date() });
    }
  }

  await audit("evidence", ev.id, "Evidence registered", `"${ev.title}" registered for vendor #${vendorId}.`, user.id);
  await audit("vendor", vendorId, "Evidence registered", `"${ev.title}" added to the evidence register.`, user.id);
  revalidatePath(`/vendors/${vendorId}`);
  if (assessmentId) revalidatePath(`/assessments/${assessmentId}`);
}

export async function reviewEvidenceAction(formData: FormData) {
  const user = await mustUser();
  if (!can(user, "review")) throw new Error("Not permitted");
  const id = intOrNull(str(formData, "id"));
  if (!id) throw new Error("id required");
  const status = str(formData, "status");
  if (!["verified", "rejected", "clarification_requested", "submitted"].includes(status)) throw new Error("Bad status");
  const ev = await db.query.evidence.findFirst({ where: eq(evidence.id, id) });
  if (!ev) throw new Error("Evidence not found");
  await db
    .update(evidence)
    .set({ status, reviewerNote: str(formData, "reviewerNote") || ev.reviewerNote })
    .where(eq(evidence.id, id));
  await audit("evidence", id, "Evidence reviewed", `"${ev.title}" marked ${status.replaceAll("_", " ")}.`, user.id);
  await audit("vendor", ev.vendorId, "Evidence reviewed", `"${ev.title}" marked ${status.replaceAll("_", " ")}.`, user.id);
  revalidatePath(`/vendors/${ev.vendorId}`);
  revalidatePath("/assessments");
}

/* ------------------------------ review flow ------------------------------- */

export async function submitAssessmentAction(formData: FormData) {
  const user = await mustUser();
  const id = intOrNull(str(formData, "assessmentId"));
  if (!id) throw new Error("id required");
  const a = await db.query.assessments.findFirst({ where: eq(assessments.id, id) });
  if (!a) throw new Error("Assessment not found");
  if (user.role === "vendor" && user.vendorId !== a.vendorId) throw new Error("Not yours");

  await db.update(assessments).set({ status: "in_review", submittedAt: new Date() }).where(eq(assessments.id, id));
  await db.update(vendors).set({ status: "review" }).where(eq(vendors.id, a.vendorId));
  await audit("assessment", id, "Responses submitted", `Vendor submitted questionnaire responses for review.`, user.id);
  await audit("vendor", a.vendorId, "Responses submitted", `Assessment v${a.version} submitted for review.`, user.id);
  revalidatePath(`/assessments/${id}`);
  revalidatePath(`/vendors/${a.vendorId}`);
}

export async function sendForDecisionAction(formData: FormData) {
  const user = await mustUser();
  if (!can(user, "review")) throw new Error("Not permitted");
  const id = intOrNull(str(formData, "assessmentId"));
  if (!id) throw new Error("id required");
  const a = await db.query.assessments.findFirst({ where: eq(assessments.id, id) });
  if (!a) throw new Error("Assessment not found");
  const rationale = str(formData, "rationale");
  await db
    .update(assessments)
    .set({ status: "decision_pending", reviewerId: user.id, reviewerRationale: rationale })
    .where(eq(assessments.id, id));
  await audit("assessment", id, "Sent for decision", `Reviewer sent the assessment for approval. Rationale recorded.`, user.id);
  await audit("vendor", a.vendorId, "Reviewer completed", `Assessment v${a.version} moved to decision pending.`, user.id);
  revalidatePath(`/assessments/${id}`);
  revalidatePath(`/vendors/${a.vendorId}`);
}

export async function decideAssessmentAction(formData: FormData) {
  const user = await mustUser();
  if (!can(user, "decide")) throw new Error("Not permitted");
  const id = intOrNull(str(formData, "assessmentId"));
  if (!id) throw new Error("id required");
  const decision = str(formData, "decision");
  if (!["approved", "conditionally_approved", "on_hold", "rejected"].includes(decision))
    throw new Error("Bad decision");
  const a = await db.query.assessments.findFirst({ where: eq(assessments.id, id) });
  if (!a) throw new Error("Assessment not found");
  const rationale = str(formData, "rationale");
  if (decision === "conditionally_approved" && !rationale) throw new Error("Conditions required for conditional approval");

  // reassessment horizon: 6 months for high inherent risk, else 12 - decision aid, editable later
  const months = intOrNull(str(formData, "horizonMonths")) ?? 12;
  const next = new Date(Date.now() + months * 30.4 * 86400000);

  await db
    .update(assessments)
    .set({
      status: decision === "rejected" ? "on_hold" : decision,
      decision,
      decidedById: user.id,
      decidedAt: new Date(),
      decisionRationale: rationale,
      nextReassessmentAt: next,
    })
    .where(eq(assessments.id, id));
  await db
    .update(vendors)
    .set({ status: "monitoring", nextReassessmentAt: next })
    .where(eq(vendors.id, a.vendorId));

  // conditional approval → auto-open a tracking action
  if (decision === "conditionally_approved") {
    await db.insert(actions).values({
      vendorId: a.vendorId,
      title: `Conditional approval conditions: ${rationale.slice(0, 120)}`,
      ownerName: "Vendor manager",
      dueAt: new Date(Date.now() + 60 * 86400000),
      status: "open",
    });
  }

  await audit(
    "assessment",
    id,
    "Decision recorded",
    `Decision: ${decision.replaceAll("_", " ")}. Next reassessment: ${next.toISOString().slice(0, 10)}.${rationale ? " Rationale: " + rationale : ""}`,
    user.id,
  );
  await audit("vendor", a.vendorId, "Decision recorded", `Assessment v${a.version} ${decision.replaceAll("_", " ")} by ${user.name}.`, user.id);
  revalidatePath(`/assessments/${id}`);
  revalidatePath(`/vendors/${a.vendorId}`);
}

export async function triggerReassessmentAction(formData: FormData) {
  const user = await mustUser();
  if (!can(user, "intake")) throw new Error("Not permitted");
  const vendorId = intOrNull(str(formData, "vendorId"));
  if (!vendorId) throw new Error("vendorId required");
  const reason = str(formData, "reason") || "Event-triggered reassessment";
  const a = await createAssessmentInternal(vendorId, reason, user.id);
  await audit("vendor", vendorId, "Reassessment triggered", reason, user.id);
  revalidatePath(`/vendors/${vendorId}`);
  redirect(`/assessments/${a.id}`);
}

/* ------------------------------- resilience ------------------------------- */

export async function updateResilienceAction(formData: FormData) {
  const user = await mustUser();
  if (!can(user, "review")) throw new Error("Not permitted");
  const vendorId = intOrNull(str(formData, "vendorId"));
  if (!vendorId) throw new Error("vendorId required");
  const values = {
    continuityPlanStatus: str(formData, "continuityPlanStatus") || "none",
    exerciseOutcome: str(formData, "exerciseOutcome") || "not_run",
    lastExerciseAt: dateOrNull(str(formData, "lastExerciseAt")),
    rtoHours: intOrNull(str(formData, "rtoHours")),
    notes: str(formData, "notes"),
    updatedAt: new Date(),
  };
  await db.insert(resilienceRecords).values({ vendorId, ...values }).onConflictDoUpdate({
    target: resilienceRecords.vendorId,
    set: values,
  });
  await audit("vendor", vendorId, "Resilience updated", `Continuity plan: ${values.continuityPlanStatus}; exercise: ${values.exerciseOutcome}.`, user.id);
  revalidatePath(`/vendors/${vendorId}`);
  revalidatePath("/services");
}

/* ------------------------ findings, actions, exceptions -------------------- */

export async function addFindingAction(formData: FormData) {
  const user = await mustUser();
  if (!can(user, "review")) throw new Error("Not permitted");
  const vendorId = intOrNull(str(formData, "vendorId"));
  if (!vendorId) throw new Error("vendorId required");
  const title = str(formData, "title");
  if (!title) throw new Error("Title required");
  await db.insert(findings).values({
    vendorId,
    assessmentId: intOrNull(str(formData, "assessmentId")),
    title,
    description: str(formData, "description"),
    severity: str(formData, "severity") || "medium",
    createdById: user.id,
  });
  await audit("vendor", vendorId, "Finding raised", title, user.id);
  revalidatePath(`/vendors/${vendorId}`);
  revalidatePath("/actions");
}

export async function updateFindingStatusAction(formData: FormData) {
  const user = await mustUser();
  if (!can(user, "review")) throw new Error("Not permitted");
  const id = intOrNull(str(formData, "id"));
  if (!id) throw new Error("id required");
  const status = str(formData, "status");
  await db.update(findings).set({ status }).where(eq(findings.id, id));
  const f = await db.query.findings.findFirst({ where: eq(findings.id, id) });
  if (f) await audit("vendor", f.vendorId, "Finding updated", `"${f.title}" → ${status}.`, user.id);
  revalidatePath("/actions");
  if (f) revalidatePath(`/vendors/${f.vendorId}`);
}

export async function addActionItemAction(formData: FormData) {
  const user = await mustUser();
  if (!can(user, "review")) throw new Error("Not permitted");
  const vendorId = intOrNull(str(formData, "vendorId"));
  if (!vendorId) throw new Error("vendorId required");
  const title = str(formData, "title");
  if (!title) throw new Error("Title required");
  await db.insert(actions).values({
    vendorId,
    findingId: intOrNull(str(formData, "findingId")),
    title,
    ownerName: str(formData, "ownerName") || user.name,
    dueAt: dateOrNull(str(formData, "dueAt")),
  });
  await audit("vendor", vendorId, "Action created", title, user.id);
  revalidatePath(`/vendors/${vendorId}`);
  revalidatePath("/actions");
}

export async function updateActionStatusAction(formData: FormData) {
  const user = await mustUser();
  const id = intOrNull(str(formData, "id"));
  if (!id) throw new Error("id required");
  const status = str(formData, "status");
  if (!["open", "in_progress", "done"].includes(status)) throw new Error("Bad status");
  const existing = await db.query.actions.findFirst({ where: eq(actions.id, id) });
  if (!existing) throw new Error("Action not found");
  if (user.role === "vendor" && user.vendorId !== existing.vendorId) throw new Error("Not permitted");
  await db
    .update(actions)
    .set({ status, completedAt: status === "done" ? new Date() : null })
    .where(eq(actions.id, id));
  await audit("vendor", existing.vendorId, "Action updated", `"${existing.title}" → ${status}.`, user.id);
  revalidatePath("/actions");
  revalidatePath(`/vendors/${existing.vendorId}`);
}

export async function addExceptionAction(formData: FormData) {
  const user = await mustUser();
  if (!can(user, "review")) throw new Error("Not permitted");
  const vendorId = intOrNull(str(formData, "vendorId"));
  if (!vendorId) throw new Error("vendorId required");
  await db.insert(exceptions).values({
    vendorId,
    title: str(formData, "title") || "Risk exception",
    rationale: str(formData, "rationale"),
    compensatingControls: str(formData, "compensatingControls"),
    expiresAt: dateOrNull(str(formData, "expiresAt")),
  });
  await audit("vendor", vendorId, "Exception proposed", str(formData, "title"), user.id);
  revalidatePath(`/vendors/${vendorId}`);
  revalidatePath("/exceptions");
}

export async function decideExceptionAction(formData: FormData) {
  const user = await mustUser();
  if (!can(user, "exceptionApprove")) throw new Error("Not permitted");
  const id = intOrNull(str(formData, "id"));
  if (!id) throw new Error("id required");
  const status = str(formData, "status");
  if (!["active", "retired"].includes(status)) throw new Error("Bad status");
  const ex = await db.query.exceptions.findFirst({ where: eq(exceptions.id, id) });
  if (!ex) throw new Error("Exception not found");
  await db.update(exceptions).set({ status, approvedById: user.id }).where(eq(exceptions.id, id));
  await audit("vendor", ex.vendorId, "Exception decision", `"${ex.title}" → ${status}.`, user.id);
  revalidatePath("/exceptions");
  revalidatePath(`/vendors/${ex.vendorId}`);
}
