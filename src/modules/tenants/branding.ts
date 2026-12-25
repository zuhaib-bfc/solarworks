import { eq } from "drizzle-orm";
import { getDb } from "@/core/db/client";
import { errors } from "@/core/errors";
import type { Actor } from "@/core/rbac/roles";
import { storage } from "../files/storage";
import { tenants } from "./schema";

export const BRANDING_KINDS = ["logo", "stamp", "signature"] as const;
export type BrandingKind = (typeof BRANDING_KINDS)[number];

const TYPES = ["image/png", "image/jpeg", "image/webp"];
const MAX_BYTES = 1_000_000;
const key = (kind: BrandingKind) => `branding-${kind}`; // fixed names, never user input
const field = (kind: BrandingKind) => `${kind}Mime`;

async function rawCompany(tenantId: string): Promise<Record<string, string>> {
  const [t] = await getDb().select({ company: tenants.company }).from(tenants).where(eq(tenants.id, tenantId));
  return t?.company ?? {};
}

/** Which images this company has uploaded, e.g. `{ logo: true, stamp: false, signature: false }`. */
export async function brandingFlags(tenantId: string) {
  const c = await rawCompany(tenantId);
  return Object.fromEntries(BRANDING_KINDS.map((k) => [k, Boolean(c[field(k)])])) as Record<BrandingKind, boolean>;
}

export async function loadBranding(tenantId: string, kind: BrandingKind) {
  const mime = (await rawCompany(tenantId))[field(kind)];
  if (!mime) return null;
  return { mime, bytes: await storage.get(tenantId, key(kind)) };
}

export async function saveBranding(actor: Actor, kind: BrandingKind, file: File) {
  if (actor.role !== "admin") throw errors.forbidden("Only an admin can change branding");
  if (!TYPES.includes(file.type)) throw errors.badRequest("Use a PNG, JPEG or WebP image");
  if (file.size === 0 || file.size > MAX_BYTES) throw errors.badRequest("Image must be under 1 MB");
  await storage.put(actor.tenantId, key(kind), new Uint8Array(await file.arrayBuffer()));
  const company = await rawCompany(actor.tenantId);
  await getDb().update(tenants).set({ company: { ...company, [field(kind)]: file.type } }).where(eq(tenants.id, actor.tenantId));
  return brandingFlags(actor.tenantId);
}

export async function removeBranding(actor: Actor, kind: BrandingKind) {
  if (actor.role !== "admin") throw errors.forbidden("Only an admin can change branding");
  const rest = await rawCompany(actor.tenantId);
  delete rest[field(kind)];
  await storage.remove(actor.tenantId, key(kind));
  await getDb().update(tenants).set({ company: rest }).where(eq(tenants.id, actor.tenantId));
  return brandingFlags(actor.tenantId);
}
