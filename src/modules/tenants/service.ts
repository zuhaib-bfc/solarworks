import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/core/db/client";
import { getEnv } from "@/core/env";
import { errors } from "@/core/errors";
import { allow } from "@/core/rate-limit";
import { uniqueSlug } from "@/lib/slug";
import { createUserWithPassword } from "../users/create-user";
import { emailSchema, nameSchema, passwordSchema } from "../users/validators";
import { tenants } from "./schema";

export const registerSchema = z.object({
  companyName: z.string().trim().min(2, "Enter your company name").max(80),
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  phone: z.string().trim().max(20).optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;

/** Creates a new company (tenant) plus its first admin user. */
export async function registerTenant(input: RegisterInput) {
  if (getEnv().REGISTRATION_OPEN === "false") throw errors.forbidden("Registration is closed. Ask your administrator for an account.");
  // shortcut: one limit for the whole server, since client IPs can be faked; limit per IP if real sign-ups ever hit it.
  if (!allow("register", 10, 3_600_000)) throw errors.badRequest("Too many registrations right now, try again later");

  const db = getDb();
  const [tenant] = await db
    .insert(tenants)
    .values({ name: input.companyName, slug: uniqueSlug(input.companyName) })
    .returning();
  if (!tenant) throw new Error("Could not create tenant");

  try {
    const user = await createUserWithPassword(tenant.id, {
      name: input.name,
      email: input.email,
      password: input.password,
      phone: input.phone,
      role: "admin",
      isSuperAdmin: true,
    });
    return { tenantId: tenant.id, userId: user.id };
  } catch (e) {
    // Do not leave an empty company behind if the admin could not be created (e.g. duplicate email).
    await db.delete(tenants).where(eq(tenants.id, tenant.id));
    throw e;
  }
}
