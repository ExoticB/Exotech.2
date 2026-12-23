import { jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import type { DiscoveryAnswers } from "@/db/repository";

export const demoRequests = pgTable("demo_requests", {
  id: uuid("id").defaultRandom().primaryKey(),
  fullName: text("full_name").notNull(),
  workEmail: text("work_email").notNull(),
  companyName: text("company_name").notNull(),
  projectCategory: text("project_category").notNull(),
  customCategory: text("custom_category"),
  projectSummary: text("project_summary").notNull(),
  discoveryAnswers: jsonb("discovery_answers").$type<DiscoveryAnswers | null>(),
  timeline: text("timeline").notNull(),
  preferredDemoSlug: text("preferred_demo_slug").notNull(),
  status: text("status").notNull().default("received"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const demoAccounts = pgTable("demo_accounts", {
  id: uuid("id").defaultRandom().primaryKey(),
  requestId: uuid("request_id")
    .notNull()
    .references(() => demoRequests.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  accessTokenHash: text("access_token_hash").notNull(),
  status: text("status").notNull().default("active"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const sandboxes = pgTable("sandboxes", {
  id: uuid("id").defaultRandom().primaryKey(),
  requestId: uuid("request_id")
    .notNull()
    .references(() => demoRequests.id, { onDelete: "cascade" }),
  demoAccountId: uuid("demo_account_id")
    .notNull()
    .references(() => demoAccounts.id, { onDelete: "cascade" }),
  provider: text("provider").notNull(),
  externalId: text("external_id").notNull(),
  slug: text("slug").notNull(),
  previewUrl: text("preview_url").notNull(),
  productionUrl: text("production_url"),
  status: text("status").notNull().default("provisioning"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  promotedAt: timestamp("promoted_at", { withTimezone: true }),
  tornDownAt: timestamp("torn_down_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const lifecycleEvents = pgTable("lifecycle_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  requestId: uuid("request_id")
    .notNull()
    .references(() => demoRequests.id, { onDelete: "cascade" }),
  sandboxId: uuid("sandbox_id").references(() => sandboxes.id, {
    onDelete: "set null",
  }),
  layer: text("layer").notNull(),
  eventType: text("event_type").notNull(),
  actor: text("actor").notNull().default("system"),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
