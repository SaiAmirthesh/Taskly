"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { authApi, saveAuthSession } from "@/lib/api";

interface AuthFormProps {
  mode: "login" | "register";
}

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const isRegister = mode === "register";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const res = isRegister
        ? await authApi.register({ name: name.trim(), email: email.trim(), password })
        : await authApi.login({ email: email.trim(), password });

      saveAuthSession(res);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-[#111112] text-zinc-100">
      {/* Left Visual Panel */}
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden border-r border-[#222326] bg-[#08090a] p-10">
        <Image
          src="/auth-visual.jpg"
          alt="Taskly neon green abstract background"
          fill
          priority
          className="object-cover"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/45"
        />

        <div className="relative z-10">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-white hover:opacity-90 transition"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-[3px] bg-[#b6f23e] text-xs font-bold text-[#09090b]">
              T
            </span>
            <span>Taskly</span>
          </Link>
        </div>

        <div className="relative z-10 max-w-md border border-white/10 bg-black/55 backdrop-blur-md rounded-[4px] p-5">
          <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#a3e635]">
            Project Management Platform
          </p>
          <p className="mt-2 text-lg font-medium leading-snug text-white">
            Plan sprints, track priorities, and move every deliverable from To Do to
            Completed without friction.
          </p>
          <div className="mt-4 flex items-center gap-4 text-[11px] font-mono text-zinc-400">
            <span>● Live Kanban</span>
            <span>● JWT Scoped</span>
            <span>● Postgres Sync</span>
          </div>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex flex-col items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-semibold text-white"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-[3px] bg-[#b6f23e] text-xs font-bold text-[#09090b]">
                T
              </span>
              <span>Taskly</span>
            </Link>
            <Link href="/" className="text-xs text-zinc-400 hover:text-[#a3e635]">
              ← Home
            </Link>
          </div>

          <div className="border border-[#27272a] bg-[#161719] rounded-[4px] p-7 sm:p-8">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 bg-[#a3e635]" />
              <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-zinc-400">
                Taskly Workspace
              </p>
            </div>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white">
              {isRegister ? "Create an account" : "Welcome back"}
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              {isRegister
                ? "Start managing sprints and tasks."
                : "Sign in to your project workspace."}
            </p>

            {error && (
              <div className="mt-4 border border-red-500/35 bg-red-500/10 rounded-[3px] px-3.5 py-2.5 text-sm text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {isRegister && (
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                    Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Sai"
                    className="w-full border border-[#2a2b2f] bg-[#111112] rounded-[3px] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#a3e635] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full border border-[#2a2b2f] bg-[#111112] rounded-[3px] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#a3e635] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={isRegister ? 8 : 1}
                  maxLength={72}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isRegister ? "At least 8 characters" : "••••••••"}
                  className="w-full border border-[#2a2b2f] bg-[#111112] rounded-[3px] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-[#a3e635] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-[3px] bg-[#a3e635] py-2.5 text-sm font-semibold text-[#09090b] hover:bg-[#bef264] disabled:opacity-50 transition cursor-pointer"
              >
                {submitting
                  ? isRegister
                    ? "Creating account..."
                    : "Signing in..."
                  : isRegister
                    ? "Create account"
                    : "Sign in"}
              </button>
            </form>

            <p className="mt-5 text-center text-xs text-zinc-400">
              {isRegister ? (
                <>
                  Already have an account?{" "}
                  <Link href="/login" className="text-[#a3e635] hover:underline">
                    Sign in
                  </Link>
                </>
              ) : (
                <>
                  Need an account?{" "}
                  <Link href="/register" className="text-[#a3e635] hover:underline">
                    Register
                  </Link>
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
