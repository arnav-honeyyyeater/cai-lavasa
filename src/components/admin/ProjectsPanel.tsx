"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Star,
  X,
} from "@phosphor-icons/react";
import { adminFetch, ConfirmDeleteButton, type FlashFn } from "./admin-client";

interface CommitteeOption {
  id: string;
  code: string;
  name: string;
  subtitle: string;
}

interface ProjectRow {
  id: string;
  slug: string;
  title: string;
  summary: string;
  problemStatement: string;
  committeeId: string | null;
  committeeCode: string | null;
  committeeName: string | null;
  builders: string[];
  techStack: string[];
  status: "active" | "completed" | "research";
  githubUrl: string | null;
  demoUrl: string | null;
  featured: boolean;
  published: boolean;
  sortOrder: number;
}

interface ProjectDraft {
  title: string;
  slug: string;
  summary: string;
  problemStatement: string;
  committeeId: string;
  buildersText: string;
  techStackText: string;
  status: "active" | "completed" | "research";
  githubUrl: string;
  demoUrl: string;
  featured: boolean;
  published: boolean;
  sortOrder: number;
}

function parseCommaList(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function ProjectsPanel({
  flash,
  onDataChange,
}: {
  flash: FlashFn;
  onDataChange: () => void;
}) {
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [committees, setCommittees] = useState<CommitteeOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState("");
  const [committeeFilter, setCommitteeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  // Create form state
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [summary, setSummary] = useState("");
  const [problemStatement, setProblemStatement] = useState("");
  const [committeeId, setCommitteeId] = useState("");
  const [buildersText, setBuildersText] = useState("");
  const [techStackText, setTechStackText] = useState("");
  const [status, setStatus] = useState<"active" | "completed" | "research">("active");
  const [githubUrl, setGithubUrl] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [featured, setFeatured] = useState(false);
  const [published, setPublished] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<ProjectDraft | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [projRes, commRes] = await Promise.all([
        adminFetch("/api/admin/projects"),
        adminFetch("/api/admin/committees"),
      ]);
      if (projRes.ok) {
        setProjects((await projRes.json()).projects ?? []);
      }
      if (commRes.ok) {
        setCommittees((await commRes.json()).committees ?? []);
      }
    } catch {
      flash("err", "Network error while loading projects.");
    } finally {
      setLoading(false);
    }
  }, [flash]);

  useEffect(() => {
    let active = true;
    Promise.all([
      adminFetch("/api/admin/projects"),
      adminFetch("/api/admin/committees"),
    ])
      .then(async ([projRes, commRes]) => {
        if (!active) return;
        if (projRes.ok) setProjects((await projRes.json()).projects ?? []);
        if (commRes.ok) setCommittees((await commRes.json()).committees ?? []);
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
    return projects.filter((p) => {
      if (committeeFilter === "none" && p.committeeId !== null) return false;
      if (
        committeeFilter !== "all" &&
        committeeFilter !== "none" &&
        p.committeeId !== committeeFilter
      ) {
        return false;
      }
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.builders.some((b) => b.toLowerCase().includes(q)) ||
        p.techStack.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [projects, search, committeeFilter, statusFilter]);

  async function createProject(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await adminFetch("/api/admin/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug: slug.trim() || null,
          summary,
          problemStatement,
          committeeId: committeeId || null,
          builders: parseCommaList(buildersText),
          techStack: parseCommaList(techStackText),
          status,
          githubUrl: githubUrl.trim() || null,
          demoUrl: demoUrl.trim() || null,
          featured,
          published,
          sortOrder: Number(sortOrder) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        return flash("err", data.error || "Could not create project.");
      }
      setTitle("");
      setSlug("");
      setSummary("");
      setProblemStatement("");
      setCommitteeId("");
      setBuildersText("");
      setTechStackText("");
      setStatus("active");
      setGithubUrl("");
      setDemoUrl("");
      setFeatured(false);
      setPublished(true);
      setSortOrder(0);
      await load();
      onDataChange();
      flash("ok", "Student build saved to /projects directory.");
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(p: ProjectRow) {
    setEditingId(p.id);
    setEditDraft({
      title: p.title,
      slug: p.slug,
      summary: p.summary,
      problemStatement: p.problemStatement,
      committeeId: p.committeeId ?? "",
      buildersText: p.builders.join(", "),
      techStackText: p.techStack.join(", "),
      status: p.status,
      githubUrl: p.githubUrl ?? "",
      demoUrl: p.demoUrl ?? "",
      featured: p.featured,
      published: p.published,
      sortOrder: p.sortOrder,
    });
  }

  async function saveEdit(id: string) {
    if (!editDraft) return;
    setSavingId(id);
    try {
      const res = await adminFetch(`/api/admin/projects/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editDraft.title,
          slug: editDraft.slug,
          summary: editDraft.summary,
          problemStatement: editDraft.problemStatement,
          committeeId: editDraft.committeeId || null,
          builders: parseCommaList(editDraft.buildersText),
          techStack: parseCommaList(editDraft.techStackText),
          status: editDraft.status,
          githubUrl: editDraft.githubUrl.trim() || null,
          demoUrl: editDraft.demoUrl.trim() || null,
          featured: editDraft.featured,
          published: editDraft.published,
          sortOrder: Number(editDraft.sortOrder) || 0,
        }),
      });
      const data = await res.json();
      if (!res.ok) return flash("err", data.error || "Could not update project.");
      setEditingId(null);
      setEditDraft(null);
      await load();
      onDataChange();
      flash("ok", "Project updated.");
    } finally {
      setSavingId(null);
    }
  }

  async function toggleField(
    p: ProjectRow,
    field: "published" | "featured",
    nextVal: boolean
  ) {
    setSavingId(p.id);
    try {
      const res = await adminFetch(`/api/admin/projects/${p.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: nextVal }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        return flash("err", data.error || "Could not update project status.");
      }
      await load();
      onDataChange();
    } finally {
      setSavingId(null);
    }
  }

  async function removeProject(id: string) {
    const res = await adminFetch(`/api/admin/projects/${id}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return flash("err", data.error || "Could not delete project.");
    }
    await load();
    onDataChange();
    flash("ok", "Project removed.");
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <form
        onSubmit={createProject}
        className="space-y-4 border border-ink-light/12 bg-night-900 p-6 lg:col-span-5"
      >
        <h2 className="font-mono text-xs font-semibold tracking-[0.14em] text-gold-400 uppercase">
          Add Student Build or Research Prototype
        </h2>

        <div>
          <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
            Project Title *
          </label>
          <input
            required
            minLength={3}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Lavasa Syllabus & Policy RAG Navigator"
            className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Slug (optional)
            </label>
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="auto-generated-from-title"
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Status
            </label>
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "active" | "completed" | "research")
              }
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            >
              <option value="active">Active Build</option>
              <option value="research">Research Track</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Committee
            </label>
            <select
              value={committeeId}
              onChange={(e) => setCommitteeId(e.target.value)}
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            >
              <option value="">Cross-Chapter / Unassigned</option>
              {committees.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} - {c.name}
                </option>
              ))}
            </select>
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
            Summary *
          </label>
          <textarea
            required
            minLength={10}
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Concise overview shown on /projects cards and homepage spotlight."
            className="mt-1.5 w-full border border-ink-light/20 bg-night-800 p-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
            Problem Statement *
          </label>
          <textarea
            required
            minLength={10}
            rows={3}
            value={problemStatement}
            onChange={(e) => setProblemStatement(e.target.value)}
            placeholder="What campus or research gap does this build address?"
            className="mt-1.5 w-full border border-ink-light/20 bg-night-800 p-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
            Builders (comma-separated)
          </label>
          <input
            value={buildersText}
            onChange={(e) => setBuildersText(e.target.value)}
            placeholder="NPU Research Track, Block 4 Fellows"
            className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
            Tech Stack (comma-separated)
          </label>
          <input
            value={techStackText}
            onChange={(e) => setTechStackText(e.target.value)}
            placeholder="Python, Ollama, Chroma, Next.js"
            className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              GitHub URL (optional)
            </label>
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/..."
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Live Demo URL (optional)
            </label>
            <input
              type="url"
              value={demoUrl}
              onChange={(e) => setDemoUrl(e.target.value)}
              placeholder="https://..."
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5 pt-1">
          <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-light/85">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
            />
            Feature on Homepage Spotlight
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-light/85">
            <input
              type="checkbox"
              checked={published}
              onChange={(e) => setPublished(e.target.checked)}
            />
            Published
          </label>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 bg-gold-500 font-mono text-xs font-semibold tracking-[0.12em] text-night-950 uppercase transition-colors hover:bg-gold-400 disabled:opacity-50"
        >
          <Plus size={14} weight="bold" />
          {submitting ? "Saving Build..." : "Publish Project"}
        </button>
      </form>

      <div className="space-y-4 lg:col-span-7">
        <div className="flex flex-wrap items-center gap-2 border border-ink-light/12 bg-night-900 p-3">
          <div className="relative min-w-[180px] flex-1">
            <MagnifyingGlass
              size={14}
              weight="bold"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-light-muted"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search builds, stacks, builders..."
              className="h-9 w-full border border-ink-light/20 bg-night-800 pr-3 pl-9 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter projects by committee"
            value={committeeFilter}
            onChange={(e) => setCommitteeFilter(e.target.value)}
            className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
          >
            <option value="all">All Committees</option>
            <option value="none">Cross-Chapter</option>
            {committees.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter projects by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="research">Research</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-28 animate-pulse border border-ink-light/10 bg-night-900"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="border border-ink-light/12 bg-night-900 p-8 text-center text-sm text-ink-light-muted">
            No student builds match this view yet.
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((p) =>
              editingId === p.id && editDraft ? (
                <div
                  key={p.id}
                  className="space-y-3 border border-gold-500/50 bg-night-900 p-5"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      aria-label="Edit project title"
                      value={editDraft.title}
                      onChange={(e) =>
                        setEditDraft((d) => (d ? { ...d, title: e.target.value } : d))
                      }
                      className="h-9 border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
                    />
                    <input
                      aria-label="Edit project slug"
                      value={editDraft.slug}
                      onChange={(e) =>
                        setEditDraft((d) => (d ? { ...d, slug: e.target.value } : d))
                      }
                      className="h-9 border border-ink-light/20 bg-night-800 px-3 font-mono text-xs text-ink-light focus:border-gold-500 focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <select
                      aria-label="Edit project committee"
                      value={editDraft.committeeId}
                      onChange={(e) =>
                        setEditDraft((d) =>
                          d ? { ...d, committeeId: e.target.value } : d
                        )
                      }
                      className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light"
                    >
                      <option value="">Cross-Chapter</option>
                      {committees.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.code} - {c.name}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Edit project status"
                      value={editDraft.status}
                      onChange={(e) =>
                        setEditDraft((d) =>
                          d
                            ? {
                                ...d,
                                status: e.target.value as
                                  | "active"
                                  | "completed"
                                  | "research",
                              }
                            : d
                        )
                      }
                      className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light"
                    >
                      <option value="active">Active</option>
                      <option value="research">Research</option>
                      <option value="completed">Completed</option>
                    </select>
                    <input
                      type="number"
                      aria-label="Edit sort order"
                      value={editDraft.sortOrder}
                      onChange={(e) =>
                        setEditDraft((d) =>
                          d ? { ...d, sortOrder: Number(e.target.value) } : d
                        )
                      }
                      className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light"
                    />
                  </div>
                  <textarea
                    rows={2}
                    aria-label="Edit project summary"
                    value={editDraft.summary}
                    onChange={(e) =>
                      setEditDraft((d) => (d ? { ...d, summary: e.target.value } : d))
                    }
                    className="w-full border border-ink-light/20 bg-night-800 p-2.5 text-xs text-ink-light"
                  />
                  <textarea
                    rows={2}
                    aria-label="Edit problem statement"
                    value={editDraft.problemStatement}
                    onChange={(e) =>
                      setEditDraft((d) =>
                        d ? { ...d, problemStatement: e.target.value } : d
                      )
                    }
                    className="w-full border border-ink-light/20 bg-night-800 p-2.5 text-xs text-ink-light"
                  />
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      aria-label="Edit builders"
                      value={editDraft.buildersText}
                      onChange={(e) =>
                        setEditDraft((d) =>
                          d ? { ...d, buildersText: e.target.value } : d
                        )
                      }
                      placeholder="Builders (comma-separated)"
                      className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light"
                    />
                    <input
                      aria-label="Edit tech stack"
                      value={editDraft.techStackText}
                      onChange={(e) =>
                        setEditDraft((d) =>
                          d ? { ...d, techStackText: e.target.value } : d
                        )
                      }
                      placeholder="Tech stack (comma-separated)"
                      className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      aria-label="Edit GitHub URL"
                      value={editDraft.githubUrl}
                      onChange={(e) =>
                        setEditDraft((d) =>
                          d ? { ...d, githubUrl: e.target.value } : d
                        )
                      }
                      placeholder="GitHub URL"
                      className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light"
                    />
                    <input
                      aria-label="Edit demo URL"
                      value={editDraft.demoUrl}
                      onChange={(e) =>
                        setEditDraft((d) => (d ? { ...d, demoUrl: e.target.value } : d))
                      }
                      placeholder="Demo URL"
                      className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-4 text-xs text-ink-light-muted">
                      <label className="flex cursor-pointer items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={editDraft.featured}
                          onChange={(e) =>
                            setEditDraft((d) =>
                              d ? { ...d, featured: e.target.checked } : d
                            )
                          }
                        />
                        Featured
                      </label>
                      <label className="flex cursor-pointer items-center gap-1.5">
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
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={savingId === p.id}
                        onClick={() => saveEdit(p.id)}
                        className="inline-flex h-8 cursor-pointer items-center gap-1 bg-gold-500 px-3 font-mono text-[10px] font-bold text-night-950 uppercase disabled:opacity-50"
                      >
                        <Check size={12} weight="bold" />
                        Save Changes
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
                  key={p.id}
                  className="flex flex-col justify-between gap-4 border border-ink-light/12 bg-night-900 p-5 sm:flex-row sm:items-start"
                >
                  <div className="min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10px] tracking-[0.14em] text-gold-400 uppercase">
                        {p.committeeCode ? `CAI | ${p.committeeCode}` : "Cross-Chapter"}
                      </span>
                      <span className="border border-ink-light/15 px-2 py-0.5 font-mono text-[10px] text-ink-light-muted uppercase">
                        {p.status}
                      </span>
                      <span className="font-mono text-[10px] text-ink-light/45">
                        /{p.slug}
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-ink-light">{p.title}</h3>
                    <p className="text-xs text-ink-light-muted">{p.summary}</p>
                    {p.builders.length > 0 && (
                      <p className="text-[11px] text-ink-light/75">
                        Builders: {p.builders.join(", ")}
                      </p>
                    )}
                    {p.techStack.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {p.techStack.map((tech) => (
                          <span
                            key={tech}
                            className="border border-ink-light/15 bg-night-800 px-2 py-0.5 font-mono text-[10px] text-ink-light-muted"
                          >
                            {tech}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={savingId === p.id}
                      onClick={() => toggleField(p, "featured", !p.featured)}
                      title={p.featured ? "Remove from spotlight" : "Feature on homepage"}
                      aria-label={
                        p.featured ? "Unfeature project" : "Feature project on homepage"
                      }
                      className={`inline-flex h-9 cursor-pointer items-center gap-1 border px-2.5 font-mono text-[10px] uppercase ${
                        p.featured
                          ? "border-gold-500/60 bg-gold-500/15 text-gold-400"
                          : "border-ink-light/20 text-ink-light-muted"
                      }`}
                    >
                      <Star size={12} weight={p.featured ? "fill" : "regular"} />
                      {p.featured ? "Featured" : "Spot"}
                    </button>
                    <button
                      type="button"
                      disabled={savingId === p.id}
                      onClick={() => toggleField(p, "published", !p.published)}
                      className={`h-9 cursor-pointer border px-3 font-mono text-[10px] uppercase ${
                        p.published
                          ? "border-ok-light/50 text-ok-light"
                          : "border-ink-light/20 text-ink-light/60"
                      }`}
                    >
                      {p.published ? "Published" : "Draft"}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(p)}
                      aria-label={`Edit ${p.title}`}
                      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center border border-ink-light/20 text-ink-light/80 hover:border-gold-500 hover:text-gold-400"
                    >
                      <PencilSimple size={15} />
                    </button>
                    <ConfirmDeleteButton
                      label={`Delete project ${p.title}`}
                      onConfirm={() => removeProject(p.id)}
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
