import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { AwsClient } from "aws4fetch";
import { getEnv } from "@/core/env";

const root = () => path.resolve(/* turbopackIgnore: true */ process.env.UPLOAD_DIR || "uploads");
// Keys are built from database UUIDs only, never from user-supplied file names.
const target = (tenantId: string, id: string) => path.join(root(), tenantId, id);

const disk = {
  async put(tenantId: string, id: string, bytes: Uint8Array<ArrayBuffer>) {
    await mkdir(path.join(root(), tenantId), { recursive: true });
    await writeFile(target(tenantId, id), bytes);
  },
  get: (tenantId: string, id: string) => readFile(target(tenantId, id)),
  remove: (tenantId: string, id: string) => rm(target(tenantId, id), { force: true }),
};

async function r2(method: "PUT" | "GET" | "DELETE", tenantId: string, id: string, body?: Uint8Array<ArrayBuffer>) {
  const env = getEnv();
  const client = new AwsClient({
    accessKeyId: env.R2_ACCESS_KEY_ID ?? "",
    secretAccessKey: env.R2_SECRET_ACCESS_KEY ?? "",
    service: "s3",
    region: "auto",
    retries: 3,
  });
  const res = await client.fetch(`${env.R2_ENDPOINT?.replace(/\/+$/, "")}/${env.R2_BUCKET}/${tenantId}/${id}`, { method, body });
  if (!res.ok) throw new Error(`R2 ${method} failed (${res.status})`);
  return res;
}

const bucket: typeof disk = {
  async put(tenantId, id, bytes) {
    await r2("PUT", tenantId, id, bytes);
  },
  get: async (tenantId, id) => Buffer.from(await (await r2("GET", tenantId, id)).arrayBuffer()),
  async remove(tenantId, id) {
    await r2("DELETE", tenantId, id);
  },
};

const backend = () => (getEnv().R2_BUCKET ? bucket : disk);

/** Uploaded files: Cloudflare R2 when the `R2_*` variables are set, otherwise the local disk. */
export const storage: typeof disk = {
  put: (...args) => backend().put(...args),
  get: (...args) => backend().get(...args),
  remove: (...args) => backend().remove(...args),
};
