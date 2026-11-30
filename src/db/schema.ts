import {
  pgTable,
  serial,
  integer,
  text,
  boolean,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/* -------------------------------------------------------------------------- */
/*  VRAP - Vendor Risk Assessment Portal schema                                */
/* -------------------------------------------------------------------------- */

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"),
  // admin | reviewer | approver | vendor | auditor
  role: text("role").notNull().default("reviewer"),
  // for vendor representatives: which vendor they belong to
  vendorId: integer("vendor_id"),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const businessServices = pgTable("business_services", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  description: text("description").notNull().default(""),
  // low | medium | high | critical
  criticality: text("criticality").notNull().default("medium"),
  owner: text("owner").notNull().default(""),
  rtoHours: integer("rto_hours"),
});

export const vendors = pgTable("vendors", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  category: text("category").notNull().default("General"),
  // intake | assessment | review | monitoring | reassessment_due
  status: text("status").notNull().default("intake"),
  country: text("country").notNull().default(""),
  ownerName: text("owner_name").notNull().default(""), // internal relationship owner
  contactName: text("contact_name").notNull().default(""),
  contactEmail: text("contact_email").notNull().default(""),
  // inherent exposure inputs, 1 (very low) .. 5 (very high)
  serviceCriticality: integer("service_criticality").notNull().default(3),
  dataSensitivity: integer("data_sensitivity").notNull().default(3),
  systemAccess: integer("system_access").notNull().default(3),
  geographicExposure: integer("geographic_exposure").notNull().default(2),
  personalDataFlag: boolean("personal_data_flag").notNull().default(false),
  aiUseFlag: boolean("ai_use_flag").notNull().default(false),
  notes: text("notes").notNull().default(""),
  onboardedAt: timestamp("onboarded_at", { mode: "date" })
    .notNull()
    .defaultNow(),
  nextReassessmentAt: timestamp("next_reassessment_at", { mode: "date" }),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const vendorServices = pgTable(
  "vendor_services",
  {
    id: serial("id").primaryKey(),
    vendorId: integer("vendor_id")
      .notNull()
      .references(() => vendors.id, { onDelete: "cascade" }),
    serviceId: integer("service_id")
      .notNull()
      .references(() => businessServices.id, { onDelete: "cascade" }),
    // primary | partial | backup
    dependencyLevel: text("dependency_level").notNull().default("partial"),
    // optional concentration indicator 0-100 (% of service delivery via vendor)
    concentration: integer("concentration"),
    notes: text("notes").notNull().default(""),
  },
  (t) => [uniqueIndex("vendor_service_unique").on(t.vendorId, t.serviceId)],
);

export const questionTemplates = pgTable("question_templates", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  version: text("version").notNull().default("1.0"),
  description: text("description").notNull().default(""),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const questions = pgTable("questions", {
  id: serial("id").primaryKey(),
  templateId: integer("template_id")
    .notNull()
    .references(() => questionTemplates.id, { onDelete: "cascade" }),
  domain: text("domain").notNull().default("General"),
  text: text("text").notNull(),
  weight: integer("weight").notNull().default(10),
  evidenceRequired: boolean("evidence_required").notNull().default(true),
  position: integer("position").notNull().default(0),
});

export const assessments = pgTable("assessments", {
  id: serial("id").primaryKey(),
  vendorId: integer("vendor_id")
    .notNull()
    .references(() => vendors.id, { onDelete: "cascade" }),
  templateId: integer("template_id")
    .notNull()
    .references(() => questionTemplates.id),
  version: integer("version").notNull().default(1),
  // draft | issued | in_review | decision_pending | approved |
  // conditionally_approved | on_hold | expired
  status: text("status").notNull().default("draft"),
  triggerReason: text("trigger_reason"),
  issuedAt: timestamp("issued_at", { mode: "date" }),
  dueAt: timestamp("due_at", { mode: "date" }),
  submittedAt: timestamp("submitted_at", { mode: "date" }),
  reviewerId: integer("reviewer_id"),
  reviewerRationale: text("reviewer_rationale"),
  decision: text("decision"), // approved | conditionally_approved | on_hold | rejected
  decidedById: integer("decided_by_id"),
  decidedAt: timestamp("decided_at", { mode: "date" }),
  decisionRationale: text("decision_rationale"),
  nextReassessmentAt: timestamp("next_reassessment_at", { mode: "date" }),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const answers = pgTable(
  "answers",
  {
    id: serial("id").primaryKey(),
    assessmentId: integer("assessment_id")
      .notNull()
      .references(() => assessments.id, { onDelete: "cascade" }),
    questionId: integer("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    // yes | partial | no | na | null (unanswered)
    response: text("response"),
    comment: text("comment").notNull().default(""),
    evidenceId: integer("evidence_id"),
    updatedAt: timestamp("updated_at", { mode: "date" })
      .notNull()
      .defaultNow(),
  },
  (t) => [uniqueIndex("assessment_question_unique").on(t.assessmentId, t.questionId)],
);

export const evidence = pgTable("evidence", {
  id: serial("id").primaryKey(),
  vendorId: integer("vendor_id")
    .notNull()
    .references(() => vendors.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  // policy | certificate | report | test | contract | other
  type: text("type").notNull().default("other"),
  fileName: text("file_name").notNull().default(""),
  owner: text("owner").notNull().default(""),
  // missing is a placeholder row (nothing uploaded yet)
  // missing | submitted | verified | rejected | clarification_requested
  status: text("status").notNull().default("submitted"),
  version: integer("version").notNull().default(1),
  uploadedAt: timestamp("uploaded_at", { mode: "date" }).notNull().defaultNow(),
  validUntil: timestamp("valid_until", { mode: "date" }),
  reviewerNote: text("reviewer_note").notNull().default(""),
  uploadedById: integer("uploaded_by_id"),
});

export const resilienceRecords = pgTable("resilience_records", {
  id: serial("id").primaryKey(),
  vendorId: integer("vendor_id")
    .notNull()
    .unique()
    .references(() => vendors.id, { onDelete: "cascade" }),
  // none | draft | approved | tested
  continuityPlanStatus: text("continuity_plan_status").notNull().default("none"),
  lastExerciseAt: timestamp("last_exercise_at", { mode: "date" }),
  // passed | partial | failed | not_run
  exerciseOutcome: text("exercise_outcome").notNull().default("not_run"),
  rtoHours: integer("rto_hours"),
  notes: text("notes").notNull().default(""),
  updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
});

export const findings = pgTable("findings", {
  id: serial("id").primaryKey(),
  vendorId: integer("vendor_id")
    .notNull()
    .references(() => vendors.id, { onDelete: "cascade" }),
  assessmentId: integer("assessment_id"),
  title: text("title").notNull(),
  description: text("description").notNull().default(""),
  // low | medium | high | critical
  severity: text("severity").notNull().default("medium"),
  // open | in_progress | mitigated | accepted | closed
  status: text("status").notNull().default("open"),
  createdById: integer("created_by_id"),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const actions = pgTable("actions", {
  id: serial("id").primaryKey(),
  vendorId: integer("vendor_id")
    .notNull()
    .references(() => vendors.id, { onDelete: "cascade" }),
  findingId: integer("finding_id"),
  title: text("title").notNull(),
  ownerName: text("owner_name").notNull().default(""),
  dueAt: timestamp("due_at", { mode: "date" }),
  // open | in_progress | done
  status: text("status").notNull().default("open"),
  completedAt: timestamp("completed_at", { mode: "date" }),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const exceptions = pgTable("exceptions", {
  id: serial("id").primaryKey(),
  vendorId: integer("vendor_id")
    .notNull()
    .references(() => vendors.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  rationale: text("rationale").notNull().default(""),
  compensatingControls: text("compensating_controls").notNull().default(""),
  // proposed | active | retired
  status: text("status").notNull().default("proposed"),
  expiresAt: timestamp("expires_at", { mode: "date" }),
  approvedById: integer("approved_by_id"),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const auditEvents = pgTable("audit_events", {
  id: serial("id").primaryKey(),
  actorId: integer("actor_id"),
  actorName: text("actor_name").notNull().default("System"),
  entityType: text("entity_type").notNull().default(""), // vendor | assessment | evidence | action ...
  entityId: integer("entity_id"),
  action: text("action").notNull().default(""),
  detail: text("detail").notNull().default(""),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});
