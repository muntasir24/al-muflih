"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, AlertCircle, CheckCircle2, Lock } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import { AlMuflihSpinner } from "@/components/ui/AlMuflihSpinner";

interface AuthFormProps {
  initialMode: "sign-in" | "sign-up";
  envReady: boolean;
}

export function AuthForm({ initialMode, envReady }: AuthFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"sign-in" | "sign-up">(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (!envReady) {
      setError(
        "Please fill in the 3 required variables in `.env.local` first (see SETUP.md), run `npm run db:push`, then restart `npm run dev`."
      );
      return;
    }

    setLoading(true);
    try {
      if (mode === "sign-up") {
        const res = await authClient.signUp.email({
          email: email.trim(),
          password,
          name: name.trim() || email.split("@")[0],
        });

        if (res?.error) {
          setError(res.error.message || "Could not create account.");
          setLoading(false);
          return;
        }

        setInfo("Account created! Opening your dashboard...");
        router.push("/dashboard");
        router.refresh();
      } else {
        const res = await authClient.signIn.email({
          email: email.trim(),
          password,
        });

        if (res?.error) {
          setError(res.error.message || "Invalid email or password.");
          setLoading(false);
          return;
        }

        router.push("/dashboard");
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Authentication failed. Confirm `npm run db:push` was run on Neon Postgres."
      );
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md card-featured overflow-hidden">
      <div className="bg-[#16A34A] text-white text-[11px] font-mono font-bold text-center py-1.5 tracking-wider uppercase border-b border-[#111111]">
        ★ AL-MUFLIH PRIVATE WORKSPACE
      </div>

      <div className="p-6 sm:p-8">
        <div className="grid grid-cols-2 border-2 border-[#111111] mb-6">
          <button
            type="button"
            onClick={() => {
              setMode("sign-in");
              setError(null);
            }}
            className={`py-2 text-xs font-mono font-bold uppercase cursor-pointer transition-colors ${
              mode === "sign-in"
                ? "bg-[#111111] text-white"
                : "bg-white text-[#52525B] hover:text-[#111111]"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("sign-up");
              setError(null);
            }}
            className={`py-2 text-xs font-mono font-bold uppercase cursor-pointer transition-colors ${
              mode === "sign-up"
                ? "bg-[#111111] text-white"
                : "bg-white text-[#52525B] hover:text-[#111111]"
            }`}
          >
            Create Account
          </button>
        </div>

        <h1 className="text-2xl font-extrabold text-[#111111]">
          {mode === "sign-in" ? "Welcome Back" : "Set Up Owner Access"}
        </h1>
        <p className="text-xs text-[#52525B] mt-1">
          {mode === "sign-in"
            ? "Sign in with your configured OWNER_EMAIL to enter Al-Muflih."
            : "First time here? Sign up using the exact OWNER_EMAIL from your .env.local."}
        </p>

        {!envReady && (
          <div className="mt-4 p-3 bg-[#FFFDF0] border border-[#111111] text-xs text-[#111111]">
            <strong>Setup reminder:</strong> Complete the 3 keys in{" "}
            <code className="font-mono">.env.local</code> first (see{" "}
            <code className="font-mono">SETUP.md</code>).
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 mt-6">
          {mode === "sign-up" && (
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-[#52525B] mb-1.5">
                Your Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Abdullah"
                required
                className="input-minimal"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[#52525B] mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your-email@gmail.com"
              required
              autoComplete="email"
              className="input-minimal"
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-[#52525B] mb-1.5">
              Password (min 8 chars)
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={8}
              autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
              className="input-minimal"
            />
          </div>

          {error && (
            <div className="p-3 bg-[#FEF2F2] border border-[#DC2626] text-[#B91C1C] text-xs flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {info && (
            <div className="p-3 bg-[#ECFDF3] border border-[#16A34A] text-[#15803D] text-xs flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{info}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary py-3 text-sm disabled:opacity-60"
          >
            {loading && <AlMuflihSpinner size="xs" invert />}
            <span>
              {loading
                ? "Please wait..."
                : mode === "sign-in"
                ? "Sign In to Dashboard"
                : "Create Owner Account"}
            </span>
            {!loading && <ArrowRight className="w-4 h-4" />}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-[#E4E4DF] flex items-center justify-between text-[11px] font-mono text-[#52525B]">
          <span className="inline-flex items-center gap-1">
            <Lock className="w-3 h-3 text-[#16A34A]" />
            BETTER AUTH + NEON PG 18
          </span>
          <span>OWNER LOCKED</span>
        </div>
      </div>
    </div>
  );
}
