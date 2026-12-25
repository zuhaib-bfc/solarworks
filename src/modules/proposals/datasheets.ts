import { randomUUID } from "node:crypto";
import { errors } from "@/core/errors";
import type { Actor } from "@/core/rbac/roles";
import { storage } from "../files/storage";
import { COMPONENT_TYPES } from "./datasheet-types";
import { proposalsService } from "./service";

export const SHEET_TYPES = ["application/pdf", "image/png", "image/jpeg", "image/webp"];
const MAX_BYTES = 8_000_000;
const key = (proposalId: string, sheetId: string) => `datasheet-${proposalId}-${sheetId}`; // both ids are validated UUIDs

/** Attach a datasheet file to a proposal; returns the updated list. */
export async function addDatasheet(actor: Actor, proposalId: string, file: File, componentType: string) {
  if (!SHEET_TYPES.includes(file.type)) throw errors.badRequest("Upload a PDF, PNG, JPEG or WebP file");
  if (file.size === 0 || file.size > MAX_BYTES) throw errors.badRequest("File must be under 8 MB");
  const proposal = await proposalsService.get(actor, proposalId);
  const existing = proposal.config.datasheets ?? [];
  if (existing.length >= 30) throw errors.badRequest("Too many datasheets on one proposal");
  const id = randomUUID();
  await storage.put(actor.tenantId, key(proposalId, id), new Uint8Array(await file.arrayBuffer()));
  const entry = { id, name: file.name.replace(/\.[^.]+$/, "").slice(0, 200) || "Datasheet", componentType: COMPONENT_TYPES.includes(componentType) ? componentType : "Other OEM Component", mime: file.type, size: file.size };
  const updated = await proposalsService.update(actor, proposalId, { config: { datasheets: [...existing, entry] } });
  return updated.config.datasheets ?? [];
}

export async function removeDatasheet(actor: Actor, proposalId: string, sheetId: string) {
  const proposal = await proposalsService.get(actor, proposalId);
  const list = (proposal.config.datasheets ?? []).filter((d) => d.id !== sheetId);
  const updated = await proposalsService.update(actor, proposalId, { config: { datasheets: list } });
  // After the update, which is what checks permission. The sheet is already gone for the user, so a storage failure is only logged.
  await storage.remove(actor.tenantId, key(proposalId, sheetId)).catch((e) => console.error(`Orphaned file ${actor.tenantId}/${key(proposalId, sheetId)}`, e));
  return updated.config.datasheets ?? [];
}

export async function loadDatasheet(actor: Actor, proposalId: string, sheetId: string) {
  const proposal = await proposalsService.get(actor, proposalId);
  const sheet = (proposal.config.datasheets ?? []).find((d) => d.id === sheetId);
  const bytes = sheet ? await storage.get(actor.tenantId, key(proposalId, sheetId)) : null;
  if (!sheet || !bytes) throw errors.notFound("Datasheet not found");
  return { sheet, bytes };
}
