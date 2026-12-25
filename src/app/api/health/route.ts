import { route } from "@/core/api/handler";
import { getDb } from "@/core/db/client";
import { tenants } from "@/modules/tenants/schema";

export const dynamic = "force-dynamic";

export const GET = route(async () => {
  // A real table, so a deploy without migrations is reported as unhealthy.
  await getDb().select({ id: tenants.id }).from(tenants).limit(1);
  return { status: "ok" };
});
