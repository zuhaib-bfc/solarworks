import { z } from "zod";

const R2_KEYS = ["R2_ENDPOINT", "R2_BUCKET", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY"] as const;

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:3000"),
  /** Set to `false` to stop new companies from registering. */
  REGISTRATION_OPEN: z.enum(["true", "false"]).default("true"),
  RESEND_API_KEY: z.string().optional(),
  MAIL_FROM: z.string().optional(),
  MAIL_WEBHOOK_URL: z.string().url().optional().or(z.literal("")),
  R2_ENDPOINT: z.string().url().optional().or(z.literal("")),
  R2_BUCKET: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
}).refine((e) => new Set(R2_KEYS.map((k) => Boolean(e[k]))).size === 1, `Set all of ${R2_KEYS.join(", ")}, or none`);

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/** Validated environment, parsed lazily so `next build` never needs a database. */
export function getEnv(): Env {
  cached ??= schema.parse(process.env);
  return cached;
}
