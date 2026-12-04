import { db } from "@/db";
import { assessments, businessServices, questionTemplates, resilienceRecords, standards, vendorCompliance, vendorServices, vendors } from "@/db/schema";
import { eq } from "drizzle-orm";
import { isStandardApplicable } from "@/lib/standards";
import { tierOf, DEFAULT_SCORING_PARAMS } from "@/lib/scoring";

export interface EphemeralVendorPayload {
  id: number;
  name: string;
  category: string;
  country: string;
  ownerName: string;
  contactName: string;
  contactEmail: string;
  serviceCriticality: number;
  dataSensitivity: number;
  systemAccess: number;
  geographicExposure: number;
  personalDataFlag: boolean;
  aiUseFlag: boolean;
  notes: string;
  startAssessment: boolean;
  services: { serviceId: number; dependencyLevel: string; concentration: number | null }[];
}

export const EPHEMERAL_VENDOR_COOKIE = "vrap_ephemeral_vendor";

/**
 * Hydrates a newly registered vendor into a cold serverless PGlite container
 * if the POST /vendors/new and GET /vendors/[id] hit different Vercel lambdas.
 */
export async function hydrateEphemeralVendor(payload: EphemeralVendorPayload): Promise<boolean> {
  const existing = await db.query.vendors.findFirst({ where: eq(vendors.id, payload.id) });
  if (existing) return true;

  await db
    .insert(vendors)
    .values({
      id: payload.id,
      name: payload.name,
      category: payload.category || "General",
      status: payload.startAssessment ? "assessment" : "intake",
      country: payload.country,
      ownerName: payload.ownerName,
      contactName: payload.contactName,
      contactEmail: payload.contactEmail,
      serviceCriticality: payload.serviceCriticality,
      dataSensitivity: payload.dataSensitivity,
      systemAccess: payload.systemAccess,
      geographicExposure: payload.geographicExposure,
      personalDataFlag: payload.personalDataFlag,
      aiUseFlag: payload.aiUseFlag,
      notes: payload.notes,
    })
    .onConflictDoNothing();

  for (const s of payload.services) {
    const svcExists = await db.query.businessServices.findFirst({ where: eq(businessServices.id, s.serviceId) });
    if (!svcExists) continue;
    await db
      .insert(vendorServices)
      .values({
        vendorId: payload.id,
        serviceId: s.serviceId,
        dependencyLevel: s.dependencyLevel || "partial",
        concentration: s.concentration,
      })
      .onConflictDoNothing();
  }

  await db.insert(resilienceRecords).values({ vendorId: payload.id }).onConflictDoNothing();

  const vendorRow = await db.query.vendors.findFirst({ where: eq(vendors.id, payload.id) });
  if (!vendorRow) return false;

  const stds = await db.select().from(standards).where(eq(standards.active, true));
  for (const s of stds) {
    const applicable = isStandardApplicable(s.applicability, vendorRow);
    await db
      .insert(vendorCompliance)
      .values({
        vendorId: payload.id,
        standardId: s.id,
        status: applicable ? "not_assessed" : "na",
      })
      .onConflictDoNothing();
  }

  if (payload.startAssessment) {
    const templates = await db.select().from(questionTemplates).where(eq(questionTemplates.active, true));
    const depVal = payload.services.some((d) => d.dependencyLevel === "primary") ? 85 : payload.services.length ? 60 : 20;
    const score = Math.round(
      ((payload.serviceCriticality / 5) * 100) * 0.3 +
        ((payload.dataSensitivity / 5) * 100) * 0.25 +
        ((payload.systemAccess / 5) * 100) * 0.2 +
        depVal * 0.15 +
        ((payload.geographicExposure / 5) * 100) * 0.1,
    );
    const tier = tierOf(score, DEFAULT_SCORING_PARAMS);
    const template =
      templates.find((t) => t.applicableTier === tier) ??
      templates.find((t) => t.applicableTier === "all") ??
      templates[0];
    if (template) {
      await db.insert(assessments).values({
        vendorId: payload.id,
        templateId: template.id,
        version: 1,
        status: "issued",
        triggerReason: "Initial onboarding assessment",
        issuedAt: new Date(),
        dueAt: new Date(Date.now() + 14 * 86400000),
      });
    }
  }

  return true;
}
