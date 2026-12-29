"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowsClockwise,
  Check,
  InstagramLogo,
  PencilSimple,
  Plus,
  X,
} from "@phosphor-icons/react";
import { adminFetch, ConfirmDeleteButton, type FlashFn } from "./admin-client";

interface NewsRow {
  id: string;
  title: string;
  summary: string;
  bodyMarkdown: string | null;
  category: string;
  sourceLabel: string;
  sourceType?: string;
  externalUrl: string | null;
  published: boolean;
}

interface InstagramSyncStatus {
  handle: string;
  provider: string;
  configured: boolean;
  lastSyncedAt: string | null;
  lastStatus: string;
  lastMessage: string;
  syncedCount: number;
}

export function NewsPanel({
  flash,
  onDataChange,
}: {
  flash: FlashFn;
  onDataChange: () => void;
}) {
  const [items, setItems] = useState<NewsRow[]>([]);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [bodyMarkdown, setBodyMarkdown] = useState("");
  const [category, setCategory] = useState("Campus");
  const [sourceLabel, setSourceLabel] = useState("CAI Lavasa");
  const [externalUrl, setExternalUrl] = useState("");
  const [igStatus, setIgStatus] = useState<InstagramSyncStatus | null>(null);
  const [syncingIg, setSyncingIg] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<{
    title: string;
    summary: string;
    bodyMarkdown: string;
    category: string;
    sourceLabel: string;
    externalUrl: string;
  }>({
    title: "",
    summary: "",
    bodyMarkdown: "",
    category: "",
    sourceLabel: "",
    externalUrl: "",
  });

  const load = useCallback(async () => {
    const [newsRes, igRes] = await Promise.all([
      adminFetch("/api/admin/news"),
      adminFetch("/api/admin/instagram/sync"),
    ]);
    if (newsRes.ok) setItems((await newsRes.json()).items ?? []);
    if (igRes.ok) setIgStatus(await igRes.json());
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      adminFetch("/api/admin/news"),
      adminFetch("/api/admin/instagram/sync"),
    ]).then(async ([newsRes, igRes]) => {
      if (!active) return;
      if (newsRes.ok) setItems((await newsRes.json()).items ?? []);
      if (igRes.ok) setIgStatus(await igRes.json());
    });
    return () => {
      active = false;
    };
  }, []);

  async function syncInstagram() {
    setSyncingIg(true);
    try {
      const res = await adminFetch("/api/admin/instagram/sync", { method: "POST" });
      const data = await res.json();
      await load();
      onDataChange();
      if (!res.ok) flash("err", data.error || "Instagram sync failed.");
      else flash("ok", data.message || "Instagram check complete.");
    } catch {
      flash("err", "Network error while syncing Instagram.");
    } finally {
      setSyncingIg(false);
    }
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    const res = await adminFetch("/api/admin/news", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        summary,
        bodyMarkdown: bodyMarkdown.trim() || null,
        category,
        sourceLabel,
        externalUrl: externalUrl || null,
        published: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) return flash("err", data.error || "Failed to publish news.");
    setTitle("");
    setSummary("");
    setBodyMarkdown("");
    setExternalUrl("");
    await load();
    onDataChange();
    flash("ok", "News dispatch published to homepage and /news archive.");
  }

  function startEdit(row: NewsRow) {
    setEditingId(row.id);
    setEditDraft({
      title: row.title,
      summary: row.summary,
      bodyMarkdown: row.bodyMarkdown ?? "",
      category: row.category,
      sourceLabel: row.sourceLabel,
      externalUrl: row.externalUrl ?? "",
    });
  }

  async function saveEdit(id: string) {
    const res = await adminFetch(`/api/admin/news/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: editDraft.title,
        summary: editDraft.summary,
        bodyMarkdown: editDraft.bodyMarkdown.trim() || null,
        category: editDraft.category,
        sourceLabel: editDraft.sourceLabel,
        externalUrl: editDraft.externalUrl || null,
      }),
    });
    const data = await res.json();
    if (!res.ok) return flash("err", data.error || "Could not update news item.");
    setEditingId(null);
    await load();
    onDataChange();
    flash("ok", "News item updated.");
  }

  async function togglePublish(row: NewsRow) {
    const res = await adminFetch(`/api/admin/news/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: !row.published }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return flash("err", data.error || "Could not update publish status.");
    }
    await load();
    onDataChange();
  }

  async function remove(id: string) {
    const res = await adminFetch(`/api/admin/news/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return flash("err", data.error || "Could not remove news item.");
    }
    await load();
    onDataChange();
    flash("ok", "News item removed.");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border border-gold-500/35 bg-night-900 p-5 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <InstagramLogo size={16} weight="bold" className="text-gold-400" />
            <h2 className="font-mono text-xs font-semibold tracking-[0.14em] text-gold-400 uppercase">
              Instagram Auto-Sync ({igStatus?.handle || "@cai.christlavasa"})
            </h2>
            <span className="border border-ink-light/15 px-2 py-0.5 font-mono text-[10px] text-ink-light-muted uppercase">
              {igStatus?.configured
                ? `Provider: ${igStatus.provider}`
                : "Archive + Manual"}
            </span>
          </div>
          <p className="text-xs text-ink-light-muted">
            {igStatus?.lastMessage ||
              "Syncs new posts from @cai.christlavasa directly into the News archive."}
          </p>
          {igStatus?.lastSyncedAt && (
            <p className="font-mono text-[10px] text-ink-light/55">
              Last checked: {new Date(igStatus.lastSyncedAt).toLocaleString("en-IN")}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={syncInstagram}
          disabled={syncingIg}
          className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 border border-gold-500 bg-gold-500/15 px-4 font-mono text-xs font-semibold tracking-[0.1em] text-gold-400 uppercase transition-colors hover:bg-gold-500 hover:text-night-950 disabled:opacity-50"
        >
          <ArrowsClockwise size={14} weight="bold" />
          {syncingIg ? "Syncing..." : "Sync Instagram Now"}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form
          onSubmit={create}
          className="space-y-4 border border-ink-light/12 bg-night-900 p-6 lg:col-span-5"
        >
          <h2 className="font-mono text-xs font-semibold tracking-[0.14em] text-gold-400 uppercase">
            Publish News Dispatch
          </h2>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Headline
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
              Summary
            </label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="mt-1.5 w-full border border-ink-light/20 bg-night-800 p-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Full Story (Markdown, optional)
            </label>
            <textarea
              rows={5}
              value={bodyMarkdown}
              onChange={(e) => setBodyMarkdown(e.target.value)}
              placeholder="Write paragraphs separated by blank lines for the on-site Dispatch Reader Drawer..."
              className="mt-1.5 w-full border border-ink-light/20 bg-night-800 p-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
                Category
              </label>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
                Source Desk
              </label>
              <input
                value={sourceLabel}
                onChange={(e) => setSourceLabel(e.target.value)}
                className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              External Link (optional)
            </label>
            <input
              type="url"
              value={externalUrl}
              onChange={(e) => setExternalUrl(e.target.value)}
              placeholder="https://..."
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 bg-gold-500 font-mono text-xs font-semibold tracking-[0.12em] text-night-950 uppercase transition-colors hover:bg-gold-400"
          >
            <Plus size={14} weight="bold" />
            Publish News Card
          </button>
        </form>

        <div className="space-y-3 lg:col-span-7">
          {items.map((item) =>
            editingId === item.id ? (
              <div
                key={item.id}
                className="space-y-3 border border-gold-500/50 bg-night-900 p-5"
              >
                <input
                  value={editDraft.title}
                  onChange={(e) =>
                    setEditDraft((d) => ({ ...d, title: e.target.value }))
                  }
                  className="h-9 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
                />
                <textarea
                  rows={2}
                  value={editDraft.summary}
                  onChange={(e) =>
                    setEditDraft((d) => ({ ...d, summary: e.target.value }))
                  }
                  className="w-full border border-ink-light/20 bg-night-800 p-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
                />
                <div>
                  <label className="mb-1 block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
                    Full Story (Markdown, optional)
                  </label>
                  <textarea
                    rows={4}
                    value={editDraft.bodyMarkdown}
                    onChange={(e) =>
                      setEditDraft((d) => ({ ...d, bodyMarkdown: e.target.value }))
                    }
                    placeholder="Full on-site dispatch body for the reader drawer..."
                    className="w-full border border-ink-light/20 bg-night-800 p-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input
                    value={editDraft.category}
                    onChange={(e) =>
                      setEditDraft((d) => ({ ...d, category: e.target.value }))
                    }
                    placeholder="Category"
                    className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light"
                  />
                  <input
                    value={editDraft.sourceLabel}
                    onChange={(e) =>
                      setEditDraft((d) => ({ ...d, sourceLabel: e.target.value }))
                    }
                    placeholder="Source"
                    className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light"
                  />
                  <input
                    value={editDraft.externalUrl}
                    onChange={(e) =>
                      setEditDraft((d) => ({ ...d, externalUrl: e.target.value }))
                    }
                    placeholder="External URL"
                    className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => saveEdit(item.id)}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 bg-gold-500 px-3 font-mono text-[10px] font-bold text-night-950 uppercase"
                  >
                    <Check size={12} weight="bold" />
                    Save Changes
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
                key={item.id}
                className="flex flex-col justify-between gap-4 border border-ink-light/12 bg-night-900 p-5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] tracking-[0.14em] text-gold-400 uppercase">
                      {item.category} · {item.sourceLabel}
                    </span>
                    {item.bodyMarkdown && (
                      <span className="border border-ink-light/15 px-2 py-0.5 font-mono text-[10px] text-ink-light-muted uppercase">
                        Full Story
                      </span>
                    )}
                    {item.sourceType === "instagram" && (
                      <span className="inline-flex items-center gap-1 border border-cobalt-500/40 bg-cobalt-500/15 px-2 py-0.5 font-mono text-[10px] text-ink-light uppercase">
                        <InstagramLogo size={11} weight="bold" />
                        Instagram
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-ink-light">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs text-ink-light-muted">{item.summary}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => togglePublish(item)}
                    className={`cursor-pointer border px-3 py-1.5 font-mono text-[10px] uppercase ${
                      item.published
                        ? "border-ok-light/50 text-ok-light"
                        : "border-ink-light/20 text-ink-light/60"
                    }`}
                  >
                    {item.published ? "Published" : "Draft"}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    aria-label="Edit news item"
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-ink-light/20 text-ink-light/80 hover:border-gold-500 hover:text-gold-400"
                  >
                    <PencilSimple size={15} />
                  </button>
                  <ConfirmDeleteButton
                    label="Delete news item"
                    onConfirm={() => remove(item.id)}
                  />
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
