import { describe, expect, it } from "vitest";
import { AppError } from "../errors";
import { assertCan, assertCanGrant, can } from "./can";
import type { Actor } from "./roles";

describe("can", () => {
  it("admin can do anything", () => {
    expect(can("admin", "anything", "delete")).toBe(true);
  });

  it("honours resource wildcards and exact grants", () => {
    expect(can("sales_executive", "leads", "delete")).toBe(true);
    expect(can("sales_executive", "customers", "read")).toBe(true);
    expect(can("sales_executive", "customers", "delete")).toBe(false);
  });

  it("denies resources a role has no grant for", () => {
    expect(can("installer", "invoices", "read")).toBe(false);
  });
});

describe("assertCan", () => {
  const actor: Actor = { userId: "u1", tenantId: "t1", role: "installer" };

  it("throws a 403 AppError when denied", () => {
    expect(() => assertCan(actor, "invoices", "read")).toThrow(AppError);
    try {
      assertCan(actor, "invoices", "read");
    } catch (e) {
      expect((e as AppError).status).toBe(403);
    }
  });

  it("passes when allowed", () => {
    expect(() => assertCan(actor, "tasks", "read")).not.toThrow();
  });
});

describe("assertCanGrant", () => {
  const base = { userId: "u1", tenantId: "t1", role: "sales_executive" };
  const grants = ["leads:*", "users:create"];

  it("allows only what the actor holds", () => {
    expect(() => assertCanGrant({ ...base, grants }, ["leads:read", "leads:*", "users:create"])).not.toThrow();
    for (const g of ["*", "users:*", "users:update", "customers:read"]) expect(() => assertCanGrant({ ...base, grants }, [g])).toThrow(AppError);
  });

  it("lets admins and super admins grant anything", () => {
    expect(() => assertCanGrant({ ...base, role: "admin" }, ["*"])).not.toThrow();
    expect(() => assertCanGrant({ ...base, grants: [], isSuperAdmin: true }, ["*"])).not.toThrow();
  });
});
