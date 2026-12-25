import { createHash, randomBytes } from "node:crypto";
import { and, asc, eq } from "drizzle-orm";
import { allow } from "@/core/rate-limit";
import { getDb } from "@/core/db/client";
import { errors } from "@/core/errors";
import type { Actor } from "@/core/rbac/roles";
import { tenants } from "../tenants/schema";
import { users } from "../users/schema";
import { leadsService } from "./service";
import { createLeadSchema } from "./validators";

const hash = (key: string) => createHash("sha256").update(key).digest("hex");

/** Makes a new website key (replacing any old one). The plain key is returned once and never stored. */
export async function rotateCaptureKey(actor: Actor) {
  if (actor.role !== "admin") throw errors.forbidden("Only an admin can manage the website key");
  const key = `slc_${randomBytes(24).toString("base64url")}`;
  await getDb().update(tenants).set({ captureKeyHash: hash(key) }).where(eq(tenants.id, actor.tenantId));
  return { key };
}

export async function captureKeyConfigured(actor: Actor) {
  const [t] = await getDb().select({ h: tenants.captureKeyHash }).from(tenants).where(eq(tenants.id, actor.tenantId));
  return { configured: Boolean(t?.h) };
}

/** A lead posted by the company's own website form. Needs the key; limited to 20 per minute per key. */
export async function captureLead(key: string | null, body: unknown) {
  if (!key) throw errors.unauthorized("Missing API key");
  if (!allow(`capture:${hash(key)}`, 20, 60_000)) throw errors.badRequest("Too many requests, slow down");
  const [tenant] = await getDb().select({ id: tenants.id }).from(tenants).where(and(eq(tenants.captureKeyHash, hash(key)), eq(tenants.isActive, true)));
  if (!tenant) throw errors.unauthorized("Invalid API key");
  // New leads go to the company's first admin, who can reassign them.
  const [admin] = await getDb().select({ id: users.id }).from(users).where(and(eq(users.tenantId, tenant.id), eq(users.role, "admin"), eq(users.isActive, true))).orderBy(asc(users.createdAt)).limit(1);
  if (!admin) throw errors.badRequest("This company has no active admin");

  const input = createLeadSchema.pick({ name: true, email: true, phone: true, city: true, state: true, address: true, systemSize: true }).parse(body);
  const lead = await leadsService.create({ tenantId: tenant.id, userId: admin.id, role: "admin" }, { ...input, source: "website" } as never);
  return { id: lead.id };
}
