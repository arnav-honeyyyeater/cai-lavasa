"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  DownloadSimple,
  MagnifyingGlass,
  PaperPlaneTilt,
  PencilSimple,
  Plus,
  X,
} from "@phosphor-icons/react";
import { adminFetch, ConfirmDeleteButton, type FlashFn } from "./admin-client";

interface IssueRow {
  id: string;
  issueLabel: string;
  title: string;
  excerpt: string;
  bodyMarkdown: string;
  published: boolean;
}

interface SubscriberRow {
  id: string;
  email: string;
  isActive: boolean;
  subscribedAt: string;
}

export function NewsletterPanel({
  flash,
  onDataChange,
}: {
  flash: FlashFn;
  onDataChange: () => void;
}) {
  const [issues, setIssues] = useState<IssueRow[]>([]);
  const [subscribers, setSubscribers] = useState<SubscriberRow[]>([]);
  const [subSearch, setSubSearch] = useState("");
  const [sendingId, setSendingId] = useState<string | null>(null);

  const [issueLabel, setIssueLabel] = useState("Issue 03");
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [bodyMarkdown, setBodyMarkdown] = useState("");

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    issueLabel: string;
    title: string;
    excerpt: string;
    bodyMarkdown: string;
  }>({ issueLabel: "", title: "", excerpt: "", bodyMarkdown: "" });

  const load = useCallback(async () => {
    const [iRes, sRes] = await Promise.all([
      adminFetch("/api/admin/newsletters"),
      adminFetch("/api/admin/subscribers"),
    ]);
    if (iRes.ok) setIssues((await iRes.json()).issues ?? []);
    if (sRes.ok) {
      const sData = await sRes.json();
      setSubscribers(sData.subscribers ?? []);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      adminFetch("/api/admin/newsletters").then((r) => (r.ok ? r.json() : null)),
      adminFetch("/api/admin/subscribers").then((r) => (r.ok ? r.json() : null)),
    ]).then(([iData, sData]) => {
      if (!active) return;
      if (iData) setIssues(iData.issues ?? []);
      if (sData) setSubscribers(sData.subscribers ?? []);
    });
    return () => {
      active = false;
    };
  }, []);

  const activeSubCount = useMemo(
    () => subscribers.filter((s) => s.isActive).length,
    [subscribers]
  );

  const filteredSubs = useMemo(() => {
    const q = subSearch.trim().toLowerCase();
    if (!q) return subscribers;
    return subscribers.filter((s) => s.email.toLowerCase().includes(q));
  }, [subscribers, subSearch]);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const res = await adminFetch("/api/admin/newsletters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        issueLabel,
        title,
        excerpt,
        bodyMarkdown,
        published: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) return flash("err", data.error || "Could not create newsletter issue.");
    setTitle("");
    setExcerpt("");
    setBodyMarkdown("");
    await load();
    onDataChange();
    flash("ok", "Newsletter issue published.");
  }

  function startEdit(issue: IssueRow) {
    setEditingId(issue.id);
    setEditDraft({
      issueLabel: issue.issueLabel,
      title: issue.title,
      excerpt: issue.excerpt,
      bodyMarkdown: issue.bodyMarkdown,
    });
  }

  async function saveEdit(id: string) {
    const res = await adminFetch(`/api/admin/newsletters/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editDraft),
    });
    const data = await res.json();
    if (!res.ok) return flash("err", data.error || "Could not update issue.");
    setEditingId(null);
    await load();
    onDataChange();
    flash("ok", "Newsletter issue updated.");
  }

  async function togglePublish(issue: IssueRow) {
    const res = await adminFetch(`/api/admin/newsletters/${issue.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: !issue.published }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return flash("err", data.error || "Could not update issue status.");
    }
    await load();
    onDataChange();
  }

  async function sendIssue(id: string) {
    setSendingId(id);
    try {
      const res = await adminFetch(`/api/admin/newsletters/${id}/send`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        return flash("err", data.error || "Could not send newsletter broadcast.");
      }
      flash("ok", data.message || "Newsletter broadcast processed.");
    } catch {
      flash("err", "Network error while sending newsletter.");
    } finally {
      setSendingId(null);
    }
  }

  async function removeIssue(id: string) {
    const res = await adminFetch(`/api/admin/newsletters/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return flash("err", data.error || "Could not delete newsletter issue.");
    }
    await load();
    onDataChange();
    flash("ok", "Newsletter issue deleted.");
  }

  async function toggleSubscriber(sub: SubscriberRow) {
    const res = await adminFetch(`/api/admin/subscribers/${sub.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !sub.isActive }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return flash("err", data.error || "Could not update subscriber status.");
    }
    await load();
    onDataChange();
  }

  async function deleteSubscriber(id: string) {
    const res = await adminFetch(`/api/admin/subscribers/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return flash("err", data.error || "Could not remove subscriber.");
    }
    await load();
    onDataChange();
    flash("ok", "Subscriber removed.");
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border border-ink-light/12 bg-night-900 p-5">
        <div>
          <p className="font-mono text-[10px] tracking-[0.14em] text-gold-400 uppercase">
            Active Subscribers · Sender: ai.lavasa@christuniversity.in
          </p>
          <p className="mt-1 font-display text-3xl font-bold">
            {activeSubCount}
            <span className="ml-2 text-sm font-normal text-ink-light-muted">
              / {subscribers.length} total
            </span>
          </p>
        </div>
        <a
          href="/api/admin/subscribers?format=csv"
          download="cai-lavasa-subscribers.csv"
          className="inline-flex items-center gap-2 border border-ink-light/25 px-4 py-2 font-mono text-xs uppercase transition-colors hover:border-gold-500 hover:text-gold-400"
        >
          <DownloadSimple size={15} weight="bold" />
          Export Subscribers CSV
        </a>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form
          onSubmit={create}
          className="space-y-4 border border-ink-light/12 bg-night-900 p-6 lg:col-span-5"
        >
          <h2 className="font-mono text-xs font-semibold tracking-[0.14em] text-gold-400 uppercase">
            Publish Newsletter Issue
          </h2>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Issue Label
            </label>
            <input
              required
              value={issueLabel}
              onChange={(e) => setIssueLabel(e.target.value)}
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Title
            </label>
            <input
              required
              minLength={4}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Excerpt
            </label>
            <textarea
              required
              minLength={10}
              rows={2}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              className="mt-1.5 w-full border border-ink-light/20 bg-night-800 p-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Body Paragraphs
            </label>
            <textarea
              required
              minLength={20}
              rows={5}
              value={bodyMarkdown}
              onChange={(e) => setBodyMarkdown(e.target.value)}
              className="mt-1.5 w-full border border-ink-light/20 bg-night-800 p-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 bg-gold-500 font-mono text-xs font-semibold tracking-[0.12em] text-night-950 uppercase transition-colors hover:bg-gold-400"
          >
            <Plus size={14} weight="bold" />
            Publish Issue
          </button>
        </form>

        <div className="space-y-3 lg:col-span-7">
          {issues.map((issue) =>
            editingId === issue.id ? (
              <div
                key={issue.id}
                className="space-y-3 border border-gold-500/50 bg-night-900 p-5"
              >
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input
                    value={editDraft.issueLabel}
                    onChange={(e) =>
                      setEditDraft((d) => ({ ...d, issueLabel: e.target.value }))
                    }
                    className="h-9 border border-ink-light/20 bg-night-800 px-3 text-xs text-ink-light"
                  />
                  <input
                    value={editDraft.title}
                    onChange={(e) =>
                      setEditDraft((d) => ({ ...d, title: e.target.value }))
                    }
                    className="h-9 border border-ink-light/20 bg-night-800 px-3 text-xs text-ink-light sm:col-span-2"
                  />
                </div>
                <textarea
                  rows={2}
                  value={editDraft.excerpt}
                  onChange={(e) =>
                    setEditDraft((d) => ({ ...d, excerpt: e.target.value }))
                  }
                  className="w-full border border-ink-light/20 bg-night-800 p-2.5 text-xs text-ink-light"
                />
                <textarea
                  rows={5}
                  value={editDraft.bodyMarkdown}
                  onChange={(e) =>
                    setEditDraft((d) => ({ ...d, bodyMarkdown: e.target.value }))
                  }
                  className="w-full border border-ink-light/20 bg-night-800 p-2.5 text-xs text-ink-light"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => saveEdit(issue.id)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 bg-gold-500 px-3 font-mono text-[10px] font-bold text-night-950 uppercase"
                  >
                    <Check size={12} weight="bold" />
                    Save Issue
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 border border-ink-light/20 px-3 font-mono text-[10px] text-ink-light-muted uppercase"
                  >
                    <X size={12} weight="bold" />
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div
                key={issue.id}
                className="flex flex-col justify-between gap-4 border border-ink-light/12 bg-night-900 p-5 sm:flex-row sm:items-start"
              >
                <div className="min-w-0">
                  <span className="font-mono text-[10px] tracking-[0.14em] text-gold-400 uppercase">
                    {issue.issueLabel}
                  </span>
                  <h3 className="mt-1 text-base font-semibold text-ink-light">
                    {issue.title}
                  </h3>
                  <p className="mt-1 text-xs text-ink-light-muted">{issue.excerpt}</p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => togglePublish(issue)}
                    className={`h-9 cursor-pointer border px-2.5 font-mono text-[10px] uppercase ${
                      issue.published
                        ? "border-ok-light/50 text-ok-light"
                        : "border-ink-light/20 text-ink-light/60"
                    }`}
                  >
                    {issue.published ? "Published" : "Draft"}
                  </button>
                  {issue.published && (
                    <button
                      type="button"
                      disabled={sendingId === issue.id}
                      onClick={() => sendIssue(issue.id)}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-gold-500/60 bg-gold-500/15 px-3 font-mono text-[10px] font-semibold text-gold-400 uppercase transition-colors hover:bg-gold-500 hover:text-night-950 disabled:opacity-50"
                    >
                      <PaperPlaneTilt size={12} weight="bold" />
                      {sendingId === issue.id ? "Sending..." : "Broadcast"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => startEdit(issue)}
                    aria-label="Edit newsletter issue"
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-ink-light/20 text-ink-light/80 hover:border-gold-500 hover:text-gold-400"
                  >
                    <PencilSimple size={15} />
                  </button>
                  <ConfirmDeleteButton
                    label="Delete newsletter issue"
                    onConfirm={() => removeIssue(issue.id)}
                  />
                </div>
              </div>
            )
          )}
        </div>
      </div>

      {/* Subscriber Management Table */}
      <section className="border border-ink-light/12 bg-night-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink-light/12 px-5 py-3.5">
          <h3 className="font-mono text-xs font-semibold tracking-[0.14em] text-gold-400 uppercase">
            Subscribers Directory ({filteredSubs.length})
          </h3>
          <div className="relative w-56">
            <MagnifyingGlass
              size={13}
              weight="bold"
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-light-muted"
            />
            <input
              value={subSearch}
              onChange={(e) => setSubSearch(e.target.value)}
              placeholder="Search email..."
              className="h-8 w-full border border-ink-light/20 bg-night-800 pr-3 pl-8 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-ink-light/10 font-mono text-[10px] text-ink-light-muted uppercase">
              <tr>
                <th className="px-5 py-2.5">Email</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Subscribed</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-light/10">
              {filteredSubs.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="px-5 py-6 text-center text-ink-light-muted"
                  >
                    No subscribers yet.
                  </td>
                </tr>
              ) : (
                filteredSubs.map((sub) => (
                  <tr key={sub.id}>
                    <td className="px-5 py-2.5 font-mono text-ink-light">
                      {sub.email}
                    </td>
                    <td className="px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => toggleSubscriber(sub)}
                        className={`cursor-pointer border px-2 py-0.5 font-mono text-[10px] uppercase ${
                          sub.isActive
                            ? "border-ok-light/50 text-ok-light"
                            : "border-ink-light/20 text-ink-light-muted"
                        }`}
                      >
                        {sub.isActive ? "Active" : "Paused"}
                      </button>
                    </td>
                    <td className="px-4 py-2.5 font-mono text-ink-light-muted">
                      {new Date(sub.subscribedAt).toLocaleDateString("en-IN")}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <ConfirmDeleteButton
                        compact
                        label={`Remove subscriber ${sub.email}`}
                        onConfirm={() => deleteSubscriber(sub.id)}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
