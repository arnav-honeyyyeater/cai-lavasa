"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Trash,
  X,
} from "@phosphor-icons/react";
import { AI_TOOLS } from "@/content/ai-tools";
import type { PlaybookStarterPrompt } from "@/db/schema";
import { adminFetch, ConfirmDeleteButton, type FlashFn } from "./admin-client";

interface PlaybookRow {
  id: string;
  slug: string;
  department: string;
  title: string;
  summary: string;
  recommendedToolIds: string[];
  starterPrompts: PlaybookStarterPrompt[];
  verificationChecklist: string[];
  published: boolean;
  sortOrder: number;
}

interface PlaybookDraft {
  department: string;
  title: string;
  slug: string;
  summary: string;
  recommendedToolIds: string[];
  starterPrompts: PlaybookStarterPrompt[];
  verificationChecklist: string[];
  published: boolean;
  sortOrder: number;
}

const TOOL_NAME_MAP = new Map(AI_TOOLS.map((t) => [t.id, t.name]));

function ToolSelector({
  selectedIds,
  onChange,
  searchPlaceholder = "Filter AI Atlas tools...",
}: {
  selectedIds: string[];
  onChange: (nextIds: string[]) => void;
  searchPlaceholder?: string;
}) {
  const [filter, setFilter] = useState("");
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const visibleTools = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const sorted = [...AI_TOOLS].sort((a, b) => {
      const aSel = selectedSet.has(a.id) ? 0 : 1;
      const bSel = selectedSet.has(b.id) ? 0 : 1;
      if (aSel !== bSel) return aSel - bSel;
      return a.name.localeCompare(b.name);
    });
    if (!q) return sorted.slice(0, 30);
    return sorted
      .filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q) ||
          t.id.toLowerCase().includes(q)
      )
      .slice(0, 40);
  }, [filter, selectedSet]);

  function toggleTool(id: string) {
    if (selectedSet.has(id)) {
      onChange(selectedIds.filter((x) => x !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  }

  return (
    <div className="space-y-2 border border-ink-light/15 bg-night-800/50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
          Recommended AI Tools ({selectedIds.length} selected)
        </span>
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder={searchPlaceholder}
          className="h-8 w-48 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
        />
      </div>

      {selectedIds.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedIds.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => toggleTool(id)}
              className="inline-flex cursor-pointer items-center gap-1 border border-gold-500/50 bg-gold-500/15 px-2 py-0.5 font-mono text-[10px] text-gold-400"
            >
              {TOOL_NAME_MAP.get(id) ?? id}
              <X size={10} weight="bold" />
            </button>
          ))}
        </div>
      )}

      <div className="grid max-h-44 grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
        {visibleTools.map((tool) => {
          const checked = selectedSet.has(tool.id);
          return (
            <label
              key={tool.id}
              className={`flex cursor-pointer items-center gap-2 border px-2.5 py-1.5 text-xs transition-colors ${
                checked
                  ? "border-gold-500/60 bg-gold-500/10 text-ink-light"
                  : "border-ink-light/10 bg-night-900/60 text-ink-light-muted hover:border-ink-light/30"
              }`}
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => toggleTool(tool.id)}
              />
              <span className="truncate font-medium">{tool.name}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

function StarterPromptsEditor({
  prompts,
  onChange,
}: {
  prompts: PlaybookStarterPrompt[];
  onChange: (next: PlaybookStarterPrompt[]) => void;
}) {
  function addPrompt() {
    onChange([...prompts, { title: "", prompt: "", toolId: undefined }]);
  }

  function updatePrompt(idx: number, patch: Partial<PlaybookStarterPrompt>) {
    onChange(prompts.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  }

  function removePrompt(idx: number) {
    onChange(prompts.filter((_, i) => i !== idx));
  }

  return (
    <div className="space-y-2 border border-ink-light/15 bg-night-800/50 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
          Starter Prompts ({prompts.length})
        </span>
        <button
          type="button"
          onClick={addPrompt}
          className="inline-flex h-7 cursor-pointer items-center gap-1 border border-gold-500/50 px-2 font-mono text-[10px] text-gold-400 uppercase hover:bg-gold-500 hover:text-night-950"
        >
          <Plus size={11} weight="bold" />
          Add Prompt
        </button>
      </div>
      {prompts.length === 0 ? (
        <p className="text-xs text-ink-light-muted">
          No starter prompts added yet. Add copyable departmental workflows below.
        </p>
      ) : (
        <div className="space-y-2.5">
          {prompts.map((p, idx) => (
            <div
              key={idx}
              className="space-y-2 border border-ink-light/12 bg-night-900 p-2.5"
            >
              <div className="flex items-center gap-2">
                <input
                  value={p.title}
                  onChange={(e) => updatePrompt(idx, { title: e.target.value })}
                  placeholder="Prompt title (e.g. Case Brief from Judgment)"
                  className="h-8 flex-1 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
                />
                <select
                  aria-label="Prompt linked tool"
                  value={p.toolId ?? ""}
                  onChange={(e) =>
                    updatePrompt(idx, { toolId: e.target.value || undefined })
                  }
                  className="h-8 w-36 border border-ink-light/20 bg-night-800 px-2 text-xs text-ink-light"
                >
                  <option value="">Any tool</option>
                  {AI_TOOLS.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => removePrompt(idx)}
                  aria-label={`Remove prompt ${idx + 1}`}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-err-light/30 text-err-light hover:bg-err-light/10"
                >
                  <Trash size={13} />
                </button>
              </div>
              <textarea
                rows={2}
                value={p.prompt}
                onChange={(e) => updatePrompt(idx, { prompt: e.target.value })}
                placeholder="Paste the starter prompt text..."
                className="w-full border border-ink-light/20 bg-night-800 p-2 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ChecklistEditor({
  items,
  onChange,
}: {
  items: string[];
  onChange: (next: string[]) => void;
}) {
  function addItem() {
    onChange([...items, ""]);
  }

  function updateItem(idx: number, value: string) {
    onChange(items.map((item, i) => (i === idx ? value : item)));
  }

  function removeItem(idx: number) {
    onChange(items.filter((_, i) => i !== idx));
  }

  return (
    <div className="space-y-2 border border-ink-light/15 bg-night-800/50 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
          Ethical Verification Checklist ({items.length})
        </span>
        <button
          type="button"
          onClick={addItem}
          className="inline-flex h-7 cursor-pointer items-center gap-1 border border-gold-500/50 px-2 font-mono text-[10px] text-gold-400 uppercase hover:bg-gold-500 hover:text-night-950"
        >
          <Plus size={11} weight="bold" />
          Add Check
        </button>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-ink-light-muted">
          No verification steps added yet.
        </p>
      ) : (
        <div className="space-y-1.5">
          {items.map((item, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                value={item}
                onChange={(e) => updateItem(idx, e.target.value)}
                placeholder="e.g. Verify every statutory citation against primary court PDFs."
                className="h-8 flex-1 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => removeItem(idx)}
                aria-label={`Remove checklist item ${idx + 1}`}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-err-light/30 text-err-light hover:bg-err-light/10"
              >
                <Trash size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function PlaybooksPanel({
  flash,
  onDataChange,
}: {
  flash: FlashFn;
  onDataChange: () => void;
}) {
  const [playbooks, setPlaybooks] = useState<PlaybookRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState("");

  // Create form state
  const [department, setDepartment] = useState("");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [summary, setSummary] = useState("");
  const [recommendedToolIds, setRecommendedToolIds] = useState<string[]>([]);
  const [starterPrompts, setStarterPrompts] = useState<PlaybookStarterPrompt[]>([
    { title: "", prompt: "" },
  ]);
  const [verificationChecklist, setVerificationChecklist] = useState<string[]>([""]);
  const [published, setPublished] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<PlaybookDraft | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await adminFetch("/api/admin/playbooks");
      if (res.ok) setPlaybooks((await res.json()).playbooks ?? []);
    } catch {
      flash("err", "Network error while loading playbooks.");
    } finally {
      setLoading(false);
    }
  }, [flash]);

  useEffect(() => {
    let active = true;
    adminFetch("/api/admin/playbooks")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data) setPlaybooks(data.playbooks ?? []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return playbooks;
    return playbooks.filter(
      (pb) =>
        pb.department.toLowerCase().includes(q) ||
        pb.title.toLowerCase().includes(q) ||
        pb.summary.toLowerCase().includes(q)
    );
  }, [playbooks, search]);

  function sanitizePrompts(items: PlaybookStarterPrompt[]): PlaybookStarterPrompt[] {
    return items
      .map((p) => ({
        title: p.title.trim(),
        prompt: p.prompt.trim(),
        toolId: p.toolId?.trim() || undefined,
      }))
      .filter((p) => p.title.length > 0 && p.prompt.length > 0);
  }

  function sanitizeChecklist(items: string[]): string[] {
    return items.map((s) => s.trim()).filter(Boolean);
  }

  async function createPlaybook(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await adminFetch("/api/admin/playbooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          department,
          title,
          slug: slug.trim() || null,
          summary,
          recommendedToolIds,
          starterPrompts: sanitizePrompts(starterPrompts),
          verificationChecklist: sanitizeChecklist(verificationChecklist),
          published,
          sortOrder: Number(sortOrder) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) return flash("err", data.error || "Could not create playbook.");

      setDepartment("");
      setTitle("");
      setSlug("");
      setSummary("");
      setRecommendedToolIds([]);
      setStarterPrompts([{ title: "", prompt: "" }]);
      setVerificationChecklist([""]);
      setPublished(true);
      setSortOrder(0);
      await load();
      onDataChange();
      flash("ok", "Departmental playbook published to /tools.");
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(pb: PlaybookRow) {
    setEditingId(pb.id);
    setEditDraft({
      department: pb.department,
      title: pb.title,
      slug: pb.slug,
      summary: pb.summary,
      recommendedToolIds: [...pb.recommendedToolIds],
      starterPrompts: pb.starterPrompts.map((p) => ({ ...p })),
      verificationChecklist: [...pb.verificationChecklist],
      published: pb.published,
      sortOrder: pb.sortOrder,
    });
  }

  async function saveEdit(id: string) {
    if (!editDraft) return;
    setSavingId(id);
    try {
      const res = await adminFetch(`/api/admin/playbooks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          department: editDraft.department,
          title: editDraft.title,
          slug: editDraft.slug,
          summary: editDraft.summary,
          recommendedToolIds: editDraft.recommendedToolIds,
          starterPrompts: sanitizePrompts(editDraft.starterPrompts),
          verificationChecklist: sanitizeChecklist(editDraft.verificationChecklist),
          published: editDraft.published,
          sortOrder: Number(editDraft.sortOrder) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) return flash("err", data.error || "Could not update playbook.");
      setEditingId(null);
      setEditDraft(null);
      await load();
      onDataChange();
      flash("ok", "Playbook updated.");
    } finally {
      setSavingId(null);
    }
  }

  async function togglePublish(pb: PlaybookRow) {
    setSavingId(pb.id);
    try {
      const res = await adminFetch(`/api/admin/playbooks/${pb.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published: !pb.published }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        return flash("err", data.error || "Could not update publish status.");
      }
      await load();
      onDataChange();
    } finally {
      setSavingId(null);
    }
  }

  async function removePlaybook(id: string) {
    const res = await adminFetch(`/api/admin/playbooks/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return flash("err", data.error || "Could not delete playbook.");
    }
    await load();
    onDataChange();
    flash("ok", "Playbook removed.");
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <form
        onSubmit={createPlaybook}
        className="space-y-4 border border-ink-light/12 bg-night-900 p-6 lg:col-span-5"
      >
        <h2 className="font-mono text-xs font-semibold tracking-[0.14em] text-gold-400 uppercase">
          Create Departmental AI Playbook
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Department / School *
            </label>
            <input
              required
              minLength={2}
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="School of Law"
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Sort Order
            </label>
            <input
              type="number"
              min={0}
              max={999}
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
            Playbook Title *
          </label>
          <input
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Statutory Analysis, Case Briefs & Grounded Research"
            className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
            Slug (optional)
          </label>
          <input
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="auto-generated-from-department-and-title"
            className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
            Workflow Summary *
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

        <ToolSelector
          selectedIds={recommendedToolIds}
          onChange={setRecommendedToolIds}
        />

        <StarterPromptsEditor
          prompts={starterPrompts}
          onChange={setStarterPrompts}
        />

        <ChecklistEditor
          items={verificationChecklist}
          onChange={setVerificationChecklist}
        />

        <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-light/85">
          <input
            type="checkbox"
            checked={published}
            onChange={(e) => setPublished(e.target.checked)}
          />
          Publish on /tools Departmental Workflows
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 bg-gold-500 font-mono text-xs font-semibold tracking-[0.12em] text-night-950 uppercase transition-colors hover:bg-gold-400 disabled:opacity-50"
        >
          <Plus size={14} weight="bold" />
          {submitting ? "Saving Playbook..." : "Save Playbook"}
        </button>
      </form>

      <div className="space-y-4 lg:col-span-7">
        <div className="relative border border-ink-light/12 bg-night-900 p-3">
          <MagnifyingGlass
            size={14}
            weight="bold"
            className="pointer-events-none absolute top-1/2 left-6 -translate-y-1/2 text-ink-light-muted"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search playbooks by department or title..."
            className="h-9 w-full border border-ink-light/20 bg-night-800 pr-3 pl-9 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
          />
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-32 animate-pulse border border-ink-light/10 bg-night-900"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="border border-ink-light/12 bg-night-900 p-8 text-center text-sm text-ink-light-muted">
            No departmental playbooks match this search.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((pb) =>
              editingId === pb.id && editDraft ? (
                <div
                  key={pb.id}
                  className="space-y-3 border border-gold-500/50 bg-night-900 p-5"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input
                      aria-label="Edit department"
                      value={editDraft.department}
                      onChange={(e) =>
                        setEditDraft((d) =>
                          d ? { ...d, department: e.target.value } : d
                        )
                      }
                      className="h-9 border border-ink-light/20 bg-night-800 px-3 text-xs text-ink-light"
                    />
                    <input
                      aria-label="Edit slug"
                      value={editDraft.slug}
                      onChange={(e) =>
                        setEditDraft((d) => (d ? { ...d, slug: e.target.value } : d))
                      }
                      className="h-9 border border-ink-light/20 bg-night-800 px-3 font-mono text-xs text-ink-light"
                    />
                    <input
                      type="number"
                      aria-label="Edit sort order"
                      value={editDraft.sortOrder}
                      onChange={(e) =>
                        setEditDraft((d) =>
                          d ? { ...d, sortOrder: Number(e.target.value) } : d
                        )
                      }
                      className="h-9 border border-ink-light/20 bg-night-800 px-3 text-xs text-ink-light"
                    />
                  </div>
                  <input
                    aria-label="Edit playbook title"
                    value={editDraft.title}
                    onChange={(e) =>
                      setEditDraft((d) => (d ? { ...d, title: e.target.value } : d))
                    }
                    className="h-9 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light"
                  />
                  <textarea
                    rows={2}
                    aria-label="Edit playbook summary"
                    value={editDraft.summary}
                    onChange={(e) =>
                      setEditDraft((d) => (d ? { ...d, summary: e.target.value } : d))
                    }
                    className="w-full border border-ink-light/20 bg-night-800 p-2.5 text-xs text-ink-light"
                  />
                  <ToolSelector
                    selectedIds={editDraft.recommendedToolIds}
                    onChange={(nextIds) =>
                      setEditDraft((d) =>
                        d ? { ...d, recommendedToolIds: nextIds } : d
                      )
                    }
                  />
                  <StarterPromptsEditor
                    prompts={editDraft.starterPrompts}
                    onChange={(nextPrompts) =>
                      setEditDraft((d) =>
                        d ? { ...d, starterPrompts: nextPrompts } : d
                      )
                    }
                  />
                  <ChecklistEditor
                    items={editDraft.verificationChecklist}
                    onChange={(nextChecklist) =>
                      setEditDraft((d) =>
                        d ? { ...d, verificationChecklist: nextChecklist } : d
                      )
                    }
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="flex cursor-pointer items-center gap-1.5 text-xs text-ink-light-muted">
                      <input
                        type="checkbox"
                        checked={editDraft.published}
                        onChange={(e) =>
                          setEditDraft((d) =>
                            d ? { ...d, published: e.target.checked } : d
                          )
                        }
                      />
                      Published
                    </label>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={savingId === pb.id}
                        onClick={() => saveEdit(pb.id)}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 bg-gold-500 px-3 font-mono text-[10px] font-bold text-night-950 uppercase disabled:opacity-50"
                      >
                        <Check size={12} weight="bold" />
                        Save Playbook
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditDraft(null);
                        }}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 border border-ink-light/20 px-3 font-mono text-[10px] text-ink-light-muted uppercase"
                      >
                        <X size={12} weight="bold" />
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  key={pb.id}
                  className="flex flex-col justify-between gap-4 border border-ink-light/12 bg-night-900 p-5 sm:flex-row sm:items-start"
                >
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] tracking-[0.14em] text-gold-400 uppercase">
                        {pb.department}
                      </span>
                      <span className="border border-ink-light/15 px-2 py-0.5 font-mono text-[10px] text-ink-light-muted uppercase">
                        {pb.starterPrompts.length} prompts ·{" "}
                        {pb.verificationChecklist.length} checks
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-ink-light">{pb.title}</h3>
                    <p className="text-xs text-ink-light-muted">{pb.summary}</p>
                    {pb.recommendedToolIds.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {pb.recommendedToolIds.map((toolId) => (
                          <span
                            key={toolId}
                            className="border border-cobalt-500/40 bg-cobalt-500/10 px-2 py-0.5 font-mono text-[10px] text-ink-light"
                          >
                            {TOOL_NAME_MAP.get(toolId) ?? toolId}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={savingId === pb.id}
                      onClick={() => togglePublish(pb)}
                      className={`h-9 cursor-pointer border px-3 font-mono text-[10px] uppercase ${
                        pb.published
                          ? "border-ok-light/50 text-ok-light"
                          : "border-ink-light/20 text-ink-light/60"
                      }`}
                    >
                      {pb.published ? "Published" : "Draft"}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(pb)}
                      aria-label={`Edit ${pb.title}`}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-ink-light/20 text-ink-light/80 hover:border-gold-500 hover:text-gold-400"
                    >
                      <PencilSimple size={15} />
                    </button>
                    <ConfirmDeleteButton
                      label={`Delete playbook ${pb.title}`}
                      onConfirm={() => removePlaybook(pb.id)}
                    />
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </div>
    </div>
  );
}
