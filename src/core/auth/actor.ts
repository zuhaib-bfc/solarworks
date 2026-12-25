import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { getDb } from "../db/client";
import { errors } from "../errors";
import { users } from "../../modules/users/schema";
import { roleGrants } from "../rbac/role-grants";
import type { Actor } from "../rbac/roles";
import { getAuth } from "./auth";

/**
 * Current signed-in user as an `Actor`, or throws 401.
 * Resolves live `isSuperAdmin`, per-user `permissions`, or custom role `grants`.
 */
export async function getActor(): Promise<Actor> {
  const session = await getAuth().api.getSession({ headers: await headers() });
  const sessionUser = session?.user;
  if (!sessionUser) throw errors.unauthorized("Please sign in");

  const db = getDb();
  const [dbUser] = await db
    .select({
      tenantId: users.tenantId,
      role: users.role,
      isActive: users.isActive,
      isSuperAdmin: users.isSuperAdmin,
      permissions: users.permissions,
    })
    .from(users)
    .where(eq(users.id, sessionUser.id));

  if (!dbUser) throw errors.unauthorized("Account not found");
  if (!dbUser.isActive) throw errors.forbidden("This account is disabled");

  let grants: readonly string[];
  if (dbUser.isSuperAdmin) {
    grants = ["*"];
  } else if (Array.isArray(dbUser.permissions)) {
    grants = dbUser.permissions;
  } else {
    grants = await roleGrants(dbUser.tenantId, dbUser.role);
  }

  return {
    userId: sessionUser.id,
    tenantId: dbUser.tenantId,
    role: dbUser.role,
    isSuperAdmin: dbUser.isSuperAdmin,
    grants,
  };
}

/** Same as `getActor` but returns null instead of throwing (for pages that redirect). */
export async function getActorOrNull(): Promise<Actor | null> {
  try {
    return await getActor();
  } catch {
    return null;
  }
}
