"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, LockSimple, ShieldCheck } from "@phosphor-icons/react";

export function AdminLoginForm({ showDevHint }: { showDevHint: boolean }) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
        setLoading(false);
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#00001c] px-4 py-12 text-white">
      <div className="w-full max-w-md border border-white/15 bg-[#070c1b] p-8 shadow-2xl">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.16em] text-[#98a3b8] uppercase hover:text-white"
          >
            <ArrowLeft size={14} weight="bold" />
            Public Site
          </Link>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] tracking-[0.16em] text-[#dfc078] uppercase">
            <ShieldCheck size={14} weight="fill" />
            RBAC Protected
          </span>
        </div>

        <div className="mt-6 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/cai-emblem.svg" alt="CAI emblem" className="h-10 w-10 object-contain" />
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight uppercase">
              CAI Admin Sign In
            </h1>
            <p className="font-mono text-[11px] tracking-[0.14em] text-[#98a3b8] uppercase">
              CHRIST University · Pune Lavasa
            </p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="mt-8 space-y-5">
          <div>
            <label
              htmlFor="admin-username"
              className="block font-mono text-[11px] tracking-[0.16em] text-[#dfc078] uppercase"
            >
              Account Username
            </label>
            <input
              id="admin-username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="root, documentation, or newsletter"
              className="mt-2 h-11 w-full border border-white/25 bg-[#0c1328] px-3.5 text-sm text-white placeholder:text-white/40 focus:border-[#b69143] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block font-mono text-[11px] tracking-[0.16em] text-[#dfc078] uppercase"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-2 h-11 w-full border border-white/25 bg-[#0c1328] px-3.5 text-sm text-white placeholder:text-white/40 focus:border-[#b69143] focus:outline-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="border border-rose-400/40 bg-rose-950/50 px-3.5 py-2.5 text-xs text-rose-200"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 bg-[#b69143] font-mono text-xs font-semibold tracking-[0.16em] text-[#00001c] uppercase transition-colors hover:bg-[#dfc078] disabled:opacity-60"
          >
            <LockSimple size={15} weight="bold" />
            {loading ? "Authenticating..." : "Sign In"}
          </button>
        </form>

        {showDevHint && (
          <div className="mt-6 border border-white/10 bg-[#0b1124] p-3.5 font-mono text-[11px] leading-relaxed text-[#98a3b8]">
            <p className="text-[#dfc078] uppercase">Local Development Accounts</p>
            <p className="mt-1">root · adminpassword</p>
            <p>documentation · adminpassword</p>
            <p>newsletter · adminpassword</p>
          </div>
        )}
      </div>
    </div>
  );
}
