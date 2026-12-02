import { redirect } from "next/navigation";
import { getOptionalSessionUser } from "@/lib/auth/owner";
import { getEnvStatus } from "@/lib/env";
import { LandingShowcase } from "@/components/landing/LandingShowcase";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getOptionalSessionUser();
  if (user) {
    redirect("/dashboard");
  }

  const envStatus = getEnvStatus();
  return <LandingShowcase envStatus={envStatus} />;
}
