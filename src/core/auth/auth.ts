import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { accounts, sessions, users, verifications } from "../db/schema";
import { getDb } from "../db/client";
import { getEnv } from "../env";
import { sendMail } from "../mail";

function createAuth() {
  const env = getEnv();
  const db = getDb();

  return betterAuth({
    secret: env.BETTER_AUTH_SECRET,
    baseURL: env.BETTER_AUTH_URL,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: { user: users, session: sessions, account: accounts, verification: verifications },
    }),
    advanced: { database: { generateId: "uuid" } },
    // Public sign-up is off: tenants register via /api/register, admins add users via /api/users.
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 8,
      resetPasswordTokenExpiresIn: 3600,
      sendResetPassword: async ({ user, url }) => {
        await sendMail({ to: user.email, subject: "Reset your password", text: `Open this link to choose a new password (valid for 1 hour):
${url}` });
      },
    },
    user: {
      additionalFields: {
        // input:false => a client can never set these through Better Auth endpoints.
        tenantId: { type: "string", required: true, input: false },
        role: { type: "string", required: true, input: false },
        isActive: { type: "boolean", required: true, input: false },
        // Better Auth silently drops any field not declared here when it creates a user.
        isSuperAdmin: { type: "boolean", required: false, input: false },
        permissions: { type: "json", required: false, input: false },
        phone: { type: "string", required: false, input: false },
        department: { type: "string", required: false, input: false },
      },
    },
    databaseHooks: {
      session: {
        create: {
          before: async (session) => {
            const [user] = await db.select({ isActive: users.isActive }).from(users).where(eq(users.id, session.userId));
            if (!user?.isActive) throw new APIError("FORBIDDEN", { message: "This account is disabled" });
            return { data: session };
          },
        },
      },
    },
    plugins: [nextCookies()],
  });
}

type AuthInstance = ReturnType<typeof createAuth>;
let instance: AuthInstance | undefined;

/** Lazy so importing this file never needs env vars (keeps `next build` DB-free). */
export function getAuth(): AuthInstance {
  instance ??= createAuth();
  return instance;
}
