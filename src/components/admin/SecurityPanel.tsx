"use client";

import { useEffect, useMemo, useState } from "react";
import { Key } from "@phosphor-icons/react";
import { adminFetch, type FlashFn } from "./admin-client";

interface AuditRow {
  id: number;
  actorRole: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata?: Record<string, unknown>;
  ipAddress: string | null;
  createdAt: string;
}

export function SecurityPanel({
  isRoot,
  flash,
  onPasswordRotated,
}: {
  isRoot: boolean;
  flash: FlashFn;
  onPasswordRotated?: () => void;
}) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [roleFilter, setRoleFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  useEffect(() => {
    if (!isRoot) return;
    adminFetch("/api/admin/audit-logs")
      .then((r) => (r.ok ? r.json() : { logs: [] }))
      .then((d) => setLogs(d.logs ?? []));
  }, [isRoot]);

  const filteredLogs = useMemo(() => {
    const q = actionFilter.trim().toLowerCase();
    return logs.filter((l) => {
      if (roleFilter !== "all" && (l.actorRole || "anon") !== roleFilter) {
        return false;
      }
      if (!q) return true;
      return (
        l.action.toLowerCase().includes(q) ||
        l.entityType.toLowerCase().includes(q)
      );
    });
  }, [logs, roleFilter, actionFilter]);

  async function rotatePassword(e: React.FormEvent) {
    e.preventDefault();
    const res = await adminFetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    if (!res.ok) return flash("err", data.error || "Password update failed.");
    setCurrentPassword("");
    setNewPassword("");
    flash("ok", "Password rotated and all other sessions revoked.");
    onPasswordRotated?.();
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <form
        onSubmit={rotatePassword}
        className="space-y-4 border border-ink-light/12 bg-night-900 p-6 lg:col-span-4"
      >
        <h2 className="flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.14em] text-gold-400 uppercase">
          <Key size={15} weight="bold" />
          Rotate Account Password
        </h2>
        <input
          type="password"
          required
          placeholder="Current password"
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          className="h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
        />
        <input
          type="password"
          required
          minLength={10}
          placeholder="New password (min 10 characters)"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          className="h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
        />
        <button
          type="submit"
          className="h-10 w-full cursor-pointer bg-gold-500 font-mono text-xs font-semibold tracking-[0.12em] text-night-950 uppercase transition-colors hover:bg-gold-400"
        >
          Update Password
        </button>
      </form>

      {isRoot && (
        <div className="border border-ink-light/12 bg-night-900 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-light/12 px-5 py-3.5">
            <h3 className="font-mono text-xs font-semibold tracking-[0.14em] text-gold-400 uppercase">
              Immutable Audit Log ({filteredLogs.length})
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter audit log by role"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="h-8 border border-ink-light/20 bg-night-800 px-2 text-xs text-ink-light"
              >
                <option value="all">All Roles</option>
                <option value="root">root</option>
                <option value="documentation">documentation</option>
                <option value="newsletter">newsletter</option>
                <option value="anon">anon</option>
              </select>
              <input
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                placeholder="Filter action..."
                className="h-8 w-40 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light"
              />
            </div>
          </div>
          <div className="max-h-[480px] overflow-x-auto overflow-y-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-ink-light/10 font-mono text-[10px] text-ink-light-muted uppercase">
                <tr>
                  <th className="px-4 py-2.5 whitespace-nowrap">Action</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Role</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Entity</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-light/10 font-mono">
                {filteredLogs.map((l) => {
                  const isOpen = expandedId === l.id;
                  return (
                    <tr
                      key={l.id}
                      onClick={() => setExpandedId(isOpen ? null : l.id)}
                      className="cursor-pointer hover:bg-night-800/40"
                    >
                      <td className="px-4 py-2.5 align-top text-ink-light">
                        <div className="whitespace-nowrap">{l.action}</div>
                        {isOpen && l.metadata && (
                          <pre className="mt-2 max-w-md overflow-x-auto border border-ink-light/15 bg-night-950 p-2 text-[10px] text-ink-light-muted">
                            {JSON.stringify(l.metadata, null, 2)}
                          </pre>
                        )}
                      </td>
                      <td className="px-4 py-2.5 align-top whitespace-nowrap text-gold-400">
                        {l.actorRole || "anon"}
                      </td>
                      <td className="px-4 py-2.5 align-top whitespace-nowrap text-ink-light-muted">
                        {l.entityType}
                      </td>
                      <td className="px-4 py-2.5 align-top whitespace-nowrap text-ink-light-muted">
                        {new Date(l.createdAt).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
