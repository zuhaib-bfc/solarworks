import { errors } from "../errors";
import { GRANTS } from "./grants";
import type { Action, Actor, BuiltinRole } from "./roles";

export function can(actorOrRole: Actor | string, resource: string, action: Action): boolean {
  if (typeof actorOrRole === "object") {
    if (actorOrRole.isSuperAdmin) return true;
    const grants = actorOrRole.grants ?? GRANTS[actorOrRole.role as BuiltinRole] ?? [];
    return grants.includes("*") || grants.includes(`${resource}:*`) || grants.includes(`${resource}:${action}`);
  }
  const grants = GRANTS[actorOrRole as BuiltinRole] ?? [];
  return grants.includes("*") || grants.includes(`${resource}:*`) || grants.includes(`${resource}:${action}`);
}

/** Nobody may hand out access they do not have themselves. */
export function assertCanGrant(actor: Actor, wanted: readonly string[]): void {
  const own = actor.isSuperAdmin ? ["*"] : (actor.grants ?? GRANTS[actor.role as BuiltinRole] ?? []);
  const covered = (g: string) => own.includes("*") || own.includes(g) || own.includes(`${g.split(":")[0]}:*`);
  if (!wanted.every(covered)) throw errors.forbidden("You cannot give or manage access that you do not have yourself");
}

/** Call at the top of every service method: `assertCan(actor, "leads", "create")`. */
export function assertCan(actor: Actor, resource: string, action: Action): void {
  if (!can(actor, resource, action)) {
    throw errors.forbidden(`Role "${actor.role}" cannot ${action} ${resource}`);
  }
}
