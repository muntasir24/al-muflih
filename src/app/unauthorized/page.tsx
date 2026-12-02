"use client";

import { useRouter } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { authClient } from "@/lib/auth/client";

export default function UnauthorizedPage() {
  const router = useRouter();

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/auth/sign-in");
    router.refresh();
  }

  return (
    <main className="min-h-[calc(100vh-140px)] flex items-center justify-center p-6">
      <div className="max-w-md w-full card-ink p-8 text-center">
        <div className="w-12 h-12 mx-auto border-2 border-[#111111] bg-[#FEF2F2] flex items-center justify-center mb-4">
          <ShieldAlert className="w-6 h-6 text-[#DC2626]" />
        </div>
        <h1 className="text-xl font-extrabold text-[#111111]">
          Private Owner Workspace
        </h1>
        <p className="text-sm text-[#52525B] mt-2">
          Your signed-in email does not match{" "}
          <code className="font-mono text-xs bg-[#F4F4F0] px-1.5 py-0.5 border border-[#E4E4DF]">
            OWNER_EMAIL
          </code>{" "}
          in <code className="font-mono text-xs">.env.local</code>.
        </p>
        <button
          type="button"
          onClick={handleSignOut}
          className="btn-secondary mt-6 px-5 py-2 text-xs"
        >
          Sign Out &amp; Use Owner Email
        </button>
      </div>
    </main>
  );
}
