import { afterAll, beforeAll, expect, it, vi } from "vitest";

beforeAll(() => {
  vi.stubEnv("DATABASE_URL", "postgres://x@localhost/x"); // never connected to
  vi.stubEnv("BETTER_AUTH_SECRET", "x".repeat(32));
});
afterAll(() => vi.unstubAllEnvs());

it("declares every custom user column, since Better Auth drops undeclared ones, and none are client-settable", async () => {
  const { getAuth } = await import("./auth");
  const fields = getAuth().options.user.additionalFields;
  expect(Object.keys(fields).sort()).toEqual(["department", "isActive", "isSuperAdmin", "permissions", "phone", "role", "tenantId"]);
  expect(Object.values(fields).every((f) => f.input === false)).toBe(true);
});
