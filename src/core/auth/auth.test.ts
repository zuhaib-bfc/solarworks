import { getTableColumns } from "drizzle-orm";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { users } from "@/modules/users/schema";

beforeAll(() => {
  vi.stubEnv("DATABASE_URL", "postgres://x@localhost/x"); // never connected to
  vi.stubEnv("BETTER_AUTH_SECRET", "x".repeat(32));
});
afterAll(() => vi.unstubAllEnvs());

it("declares every custom user column, since Better Auth drops undeclared ones, and none are client-settable", async () => {
  const { getAuth } = await import("./auth");
  const fields = getAuth().options.user.additionalFields;
  const builtIn = ["id", "name", "email", "emailVerified", "image", "createdAt", "updatedAt"];
  expect(Object.keys(fields).sort()).toEqual(Object.keys(getTableColumns(users)).filter((c) => !builtIn.includes(c)).sort());
  expect(Object.values(fields).every((f) => f.input === false)).toBe(true);
});
