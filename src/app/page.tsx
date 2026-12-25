import { redirect } from "next/navigation";
import { getActorOrNull } from "@/core/auth/actor";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  redirect((await getActorOrNull()) ? "/dashboard" : "/login");
}
