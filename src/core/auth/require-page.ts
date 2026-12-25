import { redirect } from "next/navigation";
import { can } from "../rbac/can";
import type { Action } from "../rbac/roles";
import { getActorOrNull } from "./actor";

/** Page guard: signed in and allowed to read the resource. Returns the actor plus a `may()` helper. */
export async function requirePage(resource: string) {
  const actor = await getActorOrNull();
  if (!actor) redirect("/login");
  if (!can(actor, resource, "read")) redirect("/dashboard");
  return { actor, may: (action: Action, on = resource) => can(actor, on, action) };
}
