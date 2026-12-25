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
  /** The file's bytes, or null if it does not exist. Any other failure throws. */
  get: (tenantId: string, id: string): Promise<Buffer | null> =>
    readFile(target(tenantId, id)).catch((e: NodeJS.ErrnoException) => {
      if (e.code === "ENOENT") return null;
      throw e;
    }),
  remove: (tenantId: string, id: string) => rm(target(tenantId, id), { force: true }),
};

async function r2(method: "PUT" | "GET" | "DELETE", tenantId: string, id: string, body?: Uint8Array<ArrayBuffer>) {
  const env = getEnv();
  const client = new AwsClient({
    accessKeyId: env.R2_ACCESS_KEY_ID ?? "",
    secretAccessKey: env.R2_SECRET_ACCESS_KEY ?? "",
    service: "s3",
    region: "auto",
  });
  const url = `${env.R2_ENDPOINT?.replace(/\/+$/, "")}/${env.R2_BUCKET}/${tenantId}/${id}`;
  for (let attempt = 1; ; attempt++) {
    // Not client.fetch(): Next.js turns a Request's body into a stream, which drops the Content-Length that S3 APIs require.
    const { headers } = await client.sign(url, { method, body });
    const res = await fetch(url, { method, headers, body, cache: "no-store", signal: AbortSignal.timeout(30_000) });
    if (res.ok) return res;
    const detail = await res.text();
    // Only a missing object counts as "not there"; a missing bucket is also a 404 but means the config is wrong.
    if (res.status === 404 && detail.includes("NoSuchKey")) return null;
    if (attempt === 3 || (res.status !== 429 && res.status < 500)) throw new Error(`R2 ${method} failed (${res.status}): ${detail.slice(0, 300)}`);
    await new Promise((resolve) => setTimeout(resolve, 200 * attempt));
  }
}

const bucket: typeof disk = {
  async put(tenantId, id, bytes) {
    await r2("PUT", tenantId, id, bytes);
  },
  async get(tenantId, id) {
    const res = await r2("GET", tenantId, id);
    return res && Buffer.from(await res.arrayBuffer());
  },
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
