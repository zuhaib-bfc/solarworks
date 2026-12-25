import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/core/db/client";
import { errors } from "@/core/errors";
import { assertCan, assertCanGrant } from "@/core/rbac/can";
import { GRANTS } from "@/core/rbac/grants";
import { ROLES, type Actor, type BuiltinRole } from "@/core/rbac/roles";
import { getRoleLabel } from "@/lib/roles-ui";
import { customRoles } from "./schema";

export type RoleItem = {
  id: string;
  slug: string;
  name: string;
  grants: string[];
  isBuiltin: boolean;
};

const toSlug = (name: string) =>
  name.toLowerCase().trim().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "custom_role";

/**
 * Everything a role allows now, plus the built-in defaults it falls back to when its customisation is deleted.
 * `idOrSlug` is a built-in slug or the id of a `custom_roles` row.
 */
async function currentGrants(actor: Actor, idOrSlug: string): Promise<string[]> {
  const isBuiltin = (ROLES as readonly string[]).includes(idOrSlug);
  const [row] = await getDb()
    .select({ slug: customRoles.slug, grants: customRoles.grants })
    .from(customRoles)
    .where(and(eq(customRoles.tenantId, actor.tenantId), eq(isBuiltin ? customRoles.slug : customRoles.id, idOrSlug)));
  if (!row && !isBuiltin) throw errors.notFound("Role not found");
  return [...(row?.grants ?? []), ...(GRANTS[(row?.slug ?? idOrSlug) as BuiltinRole] ?? [])];
}

export const rolesService = {
  async list(actor: Actor): Promise<RoleItem[]> {
    assertCan(actor, "users", "read");
    const rows = await getDb()
      .select()
      .from(customRoles)
      .where(eq(customRoles.tenantId, actor.tenantId))
      .orderBy(asc(customRoles.name));

    const bySlug = new Map(rows.map((r) => [r.slug, r]));
    const builtins: RoleItem[] = ROLES.map((slug) => {
      const over = bySlug.get(slug);
      return {
        id: over?.id ?? slug,
        slug,
        name: over?.name ?? getRoleLabel(slug),
        grants: over?.grants ?? [...GRANTS[slug as BuiltinRole]],
        isBuiltin: true,
      };
    });
    const custom: RoleItem[] = rows
      .filter((r) => !(ROLES as readonly string[]).includes(r.slug))
      .map((r) => ({ id: r.id, slug: r.slug, name: r.name, grants: r.grants, isBuiltin: false }));

    return [...builtins, ...custom];
  },

  async create(actor: Actor, input: { name: string; grants: string[] }) {
    assertCan(actor, "users", "create");
    assertCanGrant(actor, input.grants);
    const slug = toSlug(input.name);
    if ((ROLES as readonly string[]).includes(slug)) throw errors.conflict("A built-in role with this name already exists");
    const db = getDb();
    const [existing] = await db.select({ id: customRoles.id }).from(customRoles).where(and(eq(customRoles.tenantId, actor.tenantId), eq(customRoles.slug, slug)));
    if (existing) throw errors.conflict("A role with this name already exists");
    const [created] = await db.insert(customRoles).values({ tenantId: actor.tenantId, slug, name: input.name, grants: input.grants }).returning();
    return created!;
  },

  async update(actor: Actor, idOrSlug: string, input: { name: string; grants: string[] }) {
    assertCan(actor, "users", "update");
    if (idOrSlug === "admin") throw errors.forbidden("Admin role always keeps full access");
    const db = getDb();
    const isBuiltin = (ROLES as readonly string[]).includes(idOrSlug);
    assertCanGrant(actor, [...input.grants, ...(await currentGrants(actor, idOrSlug))]);
    if (isBuiltin) {
      await db
        .insert(customRoles)
        .values({ tenantId: actor.tenantId, slug: idOrSlug, name: input.name, grants: input.grants })
        .onConflictDoUpdate({ target: [customRoles.tenantId, customRoles.slug], set: { name: input.name, grants: input.grants } });
      return { slug: idOrSlug, name: input.name, grants: input.grants };
    }
    const [updated] = await db
      .update(customRoles)
      .set({ name: input.name, grants: input.grants })
      .where(and(eq(customRoles.tenantId, actor.tenantId), eq(customRoles.id, idOrSlug)))
      .returning();
    if (!updated) throw errors.notFound("Role not found");
    return updated;
  },

  async remove(actor: Actor, id: string) {
    assertCan(actor, "users", "update");
    if ((ROLES as readonly string[]).includes(id)) throw errors.forbidden("Built-in roles cannot be deleted");
    assertCanGrant(actor, await currentGrants(actor, id));
    await getDb().delete(customRoles).where(and(eq(customRoles.tenantId, actor.tenantId), eq(customRoles.id, id)));
    return { id };
  },
};
