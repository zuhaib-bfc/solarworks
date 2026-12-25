import { route } from "@/core/api/handler";
import { getDb } from "@/core/db/client";
import { tenants } from "@/modules/tenants/schema";

export const dynamic = "force-dynamic";

let databaseReady = false;

export const GET = route(async () => {
  // A real table, so a deploy without migrations is reported as unhealthy. Only until it first succeeds:
  // Render calls this every few seconds, which would use up a free database's monthly query limit.
  if (!databaseReady) await getDb().select({ id: tenants.id }).from(tenants).limit(1);
  databaseReady = true;
  return { status: "ok" };
});
