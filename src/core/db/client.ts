import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getEnv } from "../env";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { pgClient?: postgres.Sql };

/** Lazy singleton so hot reload in dev does not leak connections. */
export function getDb() {
  const env = getEnv();
  globalForDb.pgClient ??= postgres(env.DATABASE_URL, {
    // Prisma Postgres (free) allows 10 pooled connections; 5 leaves room for the old and new server during a deploy.
    max: env.NODE_ENV === "production" ? 5 : 3,
    // A transaction pooler can switch connections between queries, which breaks named prepared statements.
    prepare: false,
  });
  return drizzle(globalForDb.pgClient, { schema });
}

export type Db = ReturnType<typeof getDb>;
