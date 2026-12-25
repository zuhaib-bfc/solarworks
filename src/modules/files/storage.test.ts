import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const R2 = { R2_ENDPOINT: "https://acc.r2.cloudflarestorage.com/", R2_BUCKET: "docs", R2_ACCESS_KEY_ID: "id", R2_SECRET_ACCESS_KEY: "secret" };

describe("storage on R2", () => {
  beforeEach(() => {
    vi.resetModules(); // getEnv caches
    vi.stubEnv("DATABASE_URL", "postgres://x");
    vi.stubEnv("BETTER_AUTH_SECRET", "x".repeat(32));
    for (const [k, v] of Object.entries(R2)) vi.stubEnv(k, v);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("sends signed requests for <bucket>/<tenant>/<id>", async () => {
    const fetchMock = vi.fn<(req: Request) => Promise<Response>>(async () => new Response("hi"));
    vi.stubGlobal("fetch", fetchMock);
    const { storage } = await import("./storage");
    await storage.put("t1", "f1", new Uint8Array([1]));
    expect((await storage.get("t1", "f1")).toString()).toBe("hi");
    await storage.remove("t1", "f1");
    const sent = fetchMock.mock.calls.map(([r]) => r);
    expect(sent.map((r) => r.method)).toEqual(["PUT", "GET", "DELETE"]);
    for (const r of sent) {
      expect(r.url).toBe("https://acc.r2.cloudflarestorage.com/docs/t1/f1");
      expect(r.headers.get("authorization")).toContain("AWS4-HMAC-SHA256");
    }
  });

  it("throws when R2 refuses, so a failed upload is never recorded", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 403 })));
    const { storage } = await import("./storage");
    await expect(storage.put("t1", "f1", new Uint8Array([1]))).rejects.toThrow("403");
  });

  it("rejects a half-filled R2 config instead of falling back to disk", async () => {
    vi.stubEnv("R2_SECRET_ACCESS_KEY", "");
    const { getEnv } = await import("@/core/env");
    expect(() => getEnv()).toThrow("or none");
  });
});
