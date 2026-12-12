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
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-night-950 px-4 py-12 text-ink-light">
      <div className="w-full max-w-md border border-ink-light/15 bg-night-900 p-8 shadow-2xl">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.16em] text-ink-light-muted uppercase hover:text-ink-light"
          >
            <ArrowLeft size={14} weight="bold" />
            Public Site
          </Link>
          <span className="inline-flex items-center gap-1 font-mono text-[10px] tracking-[0.16em] text-gold-400 uppercase">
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
            <p className="font-mono text-[11px] tracking-[0.14em] text-ink-light-muted uppercase">
              CHRIST University · Pune Lavasa
            </p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="mt-8 space-y-5">
          <div>
            <label
              htmlFor="admin-username"
              className="block font-mono text-[11px] tracking-[0.16em] text-gold-400 uppercase"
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
              className="mt-2 h-11 w-full border border-ink-light/20 bg-night-800 px-3.5 text-sm text-ink-light placeholder:text-ink-light-muted/60 focus:border-gold-500 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block font-mono text-[11px] tracking-[0.16em] text-gold-400 uppercase"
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
              className="mt-2 h-11 w-full border border-ink-light/20 bg-night-800 px-3.5 text-sm text-ink-light placeholder:text-ink-light-muted/60 focus:border-gold-500 focus:outline-none"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="border border-err-light/40 bg-err-light/10 px-3.5 py-2.5 text-xs text-err-light"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 bg-gold-500 font-mono text-xs font-semibold tracking-[0.16em] text-night-950 uppercase transition-colors hover:bg-gold-400 disabled:opacity-60"
          >
            <LockSimple size={15} weight="bold" />
            {loading ? "Authenticating..." : "Sign In"}
          </button>
        </form>

        {showDevHint && (
          <div className="mt-6 border border-ink-light/15 bg-night-800 p-3.5 font-mono text-[11px] leading-relaxed text-ink-light-muted">
            <p className="text-gold-400 uppercase">Local Development Accounts</p>
            <p className="mt-1">root · adminpassword</p>
            <p>documentation · adminpassword</p>
            <p>newsletter · adminpassword</p>
          </div>
        )}
      </div>
    </div>
  );
}
