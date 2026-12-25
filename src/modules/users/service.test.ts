import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Actor } from "@/core/rbac/roles";

const { rows, get, update, createUser, reset } = vi.hoisted(() => ({
  rows: [] as { slug: string; grants: string[] }[], // what a custom_roles lookup returns
  get: vi.fn(),
  update: vi.fn(async () => ({})),
  createUser: vi.fn(async () => ({ id: "new" })),
  reset: vi.fn(),
}));
vi.mock("./repository", () => ({ usersRepo: { get, update } }));
vi.mock("./create-user", () => ({ createUserWithPassword: createUser, resetUserPassword: reset, revokeSessions: vi.fn() }));
vi.mock("@/core/db/client", () => ({ getDb: () => ({ select: () => ({ from: () => ({ where: async () => rows }) }) }) }));

import { rolesService } from "./roles-service";
import { usersService } from "./service";

/** May manage users, but holds little else. */
const manager: Actor = { userId: "me", tenantId: "t1", role: "hr", grants: ["users:read", "users:create", "users:update", "tasks:*"] };
const admin: Actor = { userId: "boss", tenantId: "t1", role: "admin", grants: ["*"] };
const newUser = { name: "Asha", email: "a@example.com", password: "longenough1" };
const denied = { status: 403 };

describe("a user manager cannot hand out access they do not have", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    rows.length = 0;
    get.mockResolvedValue({ id: "other", role: "none", permissions: null, isSuperAdmin: false });
  });

  it("when creating a user", async () => {
    await expect(usersService.create(manager, { ...newUser, role: "admin" })).rejects.toMatchObject(denied);
    await expect(usersService.create(manager, { ...newUser, role: "none", permissions: ["*"] })).rejects.toMatchObject(denied);
    expect(createUser).not.toHaveBeenCalled();
    await usersService.create(manager, { ...newUser, role: "none", permissions: ["tasks:read"] });
    await usersService.create(admin, { ...newUser, role: "admin", permissions: ["*"] });
    expect(createUser).toHaveBeenCalledTimes(2);
  });

  it("when editing someone else", async () => {
    await expect(usersService.update(manager, "other", { role: "admin" })).rejects.toMatchObject(denied);
    await expect(usersService.update(manager, "other", { permissions: ["*"] })).rejects.toMatchObject(denied);
    expect(update).not.toHaveBeenCalled();
    await usersService.update(manager, "other", { permissions: ["tasks:read"] });
    expect(update).toHaveBeenCalledOnce();
  });

  it("to themselves, though they can edit their own profile", async () => {
    get.mockResolvedValue({ id: "me", role: "hr", permissions: null, isSuperAdmin: false });
    await expect(usersService.update(manager, "me", { permissions: ["*"] })).rejects.toMatchObject(denied);
    await expect(usersService.update(manager, "me", { permissions: null })).rejects.toMatchObject(denied);
    await usersService.update(manager, "me", { name: "New Name" });
    expect(update).toHaveBeenCalledOnce();
  });

  it("by taking over or disabling an admin", async () => {
    get.mockResolvedValue({ id: "other", role: "admin", permissions: null, isSuperAdmin: false });
    await expect(usersService.resetPassword(manager, "other", "longenough1")).rejects.toMatchObject(denied);
    await expect(usersService.update(manager, "other", { isActive: false })).rejects.toMatchObject(denied);
    expect(reset).not.toHaveBeenCalled();
    await usersService.resetPassword(admin, "other", "longenough1");
    expect(reset).toHaveBeenCalledOnce();
  });

  it("through roles, including deleting a restriction on a built-in role", async () => {
    await expect(rolesService.create(manager, { name: "Boss", grants: ["*"] })).rejects.toMatchObject(denied);
    rows.push({ slug: "hr", grants: ["users:read"] });
    await expect(rolesService.update(manager, "role-id", { name: "HR", grants: ["*"] })).rejects.toMatchObject(denied);
    rows[0] = { slug: "sales_executive", grants: ["tasks:read"] };
    await expect(rolesService.remove(manager, "role-id")).rejects.toMatchObject(denied);
  });
});
