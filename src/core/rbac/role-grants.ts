import { and, eq } from "drizzle-orm";
import { customRoles } from "../../modules/users/schema";
import { getDb } from "../db/client";
import { GRANTS } from "./grants";
import type { BuiltinRole } from "./roles";

/** What a role allows in this company: its customised grants, or the built-in ones. */
export async function roleGrants(tenantId: string, slug: string): Promise<readonly string[]> {
  const [custom] = await getDb()
    .select({ grants: customRoles.grants })
    .from(customRoles)
    .where(and(eq(customRoles.tenantId, tenantId), eq(customRoles.slug, slug)));
  return custom?.grants ?? GRANTS[slug as BuiltinRole] ?? [];
}
