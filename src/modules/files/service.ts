import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/core/db/client";
import { errors } from "@/core/errors";
import type { Actor } from "@/core/rbac/roles";
import { activityService } from "../activity/service";
import { assertParent } from "../contacts/parent-access";
import type { Parent } from "../work/validators";
import { ALLOWED_TYPES, MAX_FILE_BYTES } from "./constants";
import { files } from "./schema";
import { storage } from "./storage";

const mine = (actor: Actor, id: string) => and(eq(files.tenantId, actor.tenantId), eq(files.id, id));

async function find(actor: Actor, id: string, action: "read" | "update") {
  const [row] = await getDb().select().from(files).where(mine(actor, id));
  if (!row) throw errors.notFound("File not found");
  await assertParent(actor, row, action);
  return row;
}

export const filesService = {
  async list(actor: Actor, parent: Parent) {
    await assertParent(actor, parent);
    return getDb()
      .select()
      .from(files)
      .where(and(eq(files.tenantId, actor.tenantId), eq(files.entityType, parent.entityType), eq(files.entityId, parent.entityId)))
      .orderBy(desc(files.createdAt));
  },

  async upload(actor: Actor, parent: Parent, file: File) {
    await assertParent(actor, parent, "update");
    const mimeType = ALLOWED_TYPES[file.name.split(".").pop()?.toLowerCase() ?? ""];
    if (!mimeType) throw errors.badRequest("Only PDF, image, Word, Excel and CSV files are allowed");
    if (file.size === 0 || file.size > MAX_FILE_BYTES) throw errors.badRequest("File must be between 1 byte and 10 MB");

    const id = crypto.randomUUID();
    await storage.put(actor.tenantId, id, new Uint8Array(await file.arrayBuffer()));
    const name = file.name.slice(-200);
    const now = new Date().toISOString();
    await getDb().insert(files).values({ id, ...parent, name, mimeType, size: file.size, tenantId: actor.tenantId, uploadedBy: actor.userId });
    await activityService.log(actor, { ...parent, kind: "updated", body: `File uploaded: ${name}` });
    return { id, name, size: file.size, createdAt: now };
  },

  async download(actor: Actor, id: string) {
    const row = await find(actor, id, "read");
    const bytes = await storage.get(actor.tenantId, id);
    if (!bytes) throw errors.notFound("File not found");
    return { ...row, bytes };
  },

  async remove(actor: Actor, id: string) {
    const row = await find(actor, id, "update");
    // Object first: if storage fails the row stays, so the user can retry instead of leaving an orphan.
    await storage.remove(actor.tenantId, id);
    await getDb().delete(files).where(mine(actor, id));
    await activityService.log(actor, { entityType: row.entityType, entityId: row.entityId, kind: "updated", body: `File removed: ${row.name}` });
    return { id };
  },
};
