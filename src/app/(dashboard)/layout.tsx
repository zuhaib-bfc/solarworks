import { redirect } from "next/navigation";
import { DashboardShell } from "@/components/layout/dashboard-shell";
import { getActorOrNull } from "@/core/auth/actor";
import { usersService } from "@/modules/users/service";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const actor = await getActorOrNull();
  if (!actor) redirect("/login");

  const me = await usersService.getSelf(actor);
  return (
    <DashboardShell user={{ name: me.name, email: me.email, role: actor.role }} role={actor.role}>
      {children}
    </DashboardShell>
  );
}
