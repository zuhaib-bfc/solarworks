import { afterEach, beforeEach, expect, it, vi } from "vitest";

const getDb = vi.hoisted(() => vi.fn(() => { throw new Error("reached the database"); }));
vi.mock("@/core/db/client", () => ({ getDb }));

const input = { companyName: "Sun", name: "Asha", email: "a@example.com", password: "longenough1" };

beforeEach(() => {
  vi.resetModules(); // fresh env cache and rate limit
  vi.stubEnv("DATABASE_URL", "postgres://x");
  vi.stubEnv("BETTER_AUTH_SECRET", "x".repeat(32));
});
afterEach(() => vi.unstubAllEnvs());

it("refuses new companies when registration is closed", async () => {
  vi.stubEnv("REGISTRATION_OPEN", "false");
  const { registerTenant } = await import("./service");
  await expect(registerTenant(input)).rejects.toMatchObject({ status: 403 });
});

it("allows 10 registrations an hour", async () => {
  const { registerTenant } = await import("./service");
  for (let i = 0; i < 10; i++) await expect(registerTenant(input)).rejects.toThrow("reached the database");
  await expect(registerTenant(input)).rejects.toThrow("Too many registrations");
});
