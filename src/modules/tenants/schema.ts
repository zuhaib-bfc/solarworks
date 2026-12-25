import { sql } from "drizzle-orm";
import { boolean, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { idColumn, timestamps } from "../../core/db/columns";

export const tenants = pgTable("tenants", {
  id: idColumn(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  /** Company profile for printed documents; see company.ts. */
  company: jsonb("company").$type<Record<string, string>>(),
  /** SHA-256 of the website lead-capture API key; the key itself is shown once and never stored. */
  captureKeyHash: text("capture_key_hash").unique(),
  /** Unused: `plan` and `trialEndsAt` are left from the removed trial, kept so no migration is needed. */
  plan: text("plan").notNull().default("trial"),
  trialEndsAt: timestamp("trial_ends_at", { withTimezone: true }).notNull().default(sql`now() + interval '7 days'`),
  isActive: boolean("is_active").notNull().default(true),
  ...timestamps(),
});

export type Tenant = typeof tenants.$inferSelect;
