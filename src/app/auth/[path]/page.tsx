import { redirect } from "next/navigation";
import { getOptionalSessionUser } from "@/lib/auth/owner";
import { getEnvStatus } from "@/lib/env";
import { AuthForm } from "@/components/auth/AuthForm";

export const dynamic = "force-dynamic";

export default async function AuthPage({
  params,
}: {
  params: Promise<{ path: string }>;
}) {
  const user = await getOptionalSessionUser();
  if (user) {
    redirect("/dashboard");
  }

  const { path } = await params;
  const initialMode = path === "sign-up" ? "sign-up" : "sign-in";
  const env = getEnvStatus();

  return (
    <main className="min-h-[calc(100vh-140px)] flex items-center justify-center p-4 sm:p-6">
      <AuthForm initialMode={initialMode} envReady={env.allReady} />
    </main>
  );
}
