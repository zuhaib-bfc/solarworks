import { getActorOrNull } from "@/core/auth/actor";
import { DashboardView } from "@/modules/dashboard/components/dashboard-view";
import { usersService } from "@/modules/users/service";

export const metadata = { title: "Dashboard" };
export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const actor = await getActorOrNull();
  if (!actor) return null; // signed out: the layout redirects to /login
  const me = await usersService.getSelf(actor);
  return <DashboardView name={me.name.split(" ")[0] ?? me.name} />;
}
