"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, MagnifyingGlass, Plus } from "@phosphor-icons/react";
import { adminFetch, ConfirmDeleteButton, type FlashFn } from "./admin-client";

interface CommitteeRow {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  memberCount: number;
}

interface TeamRow {
  id: string;
  fullName: string;
  roleTitle: string;
  department: string;
  committeeId: string | null;
  bio: string | null;
  linkedinUrl: string | null;
  isFacultySpotlight: boolean;
  published: boolean;
}

export function TeamPanel({
  flash,
  onDataChange,
}: {
  flash: FlashFn;
  onDataChange: () => void;
}) {
  const [members, setMembers] = useState<TeamRow[]>([]);
  const [committees, setCommittees] = useState<CommitteeRow[]>([]);
  const [drafts, setDrafts] = useState<
    Record<
      string,
      {
        committeeId: string;
        roleTitle: string;
        bio: string;
        linkedinUrl: string;
        isFacultySpotlight: boolean;
        published: boolean;
      }
    >
  >({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [committeeFilter, setCommitteeFilter] = useState("all");

  const [fullName, setFullName] = useState("");
  const [roleTitle, setRoleTitle] = useState("Member");
  const [selectedCommittee, setSelectedCommittee] = useState("unassigned");
  const [bio, setBio] = useState("");
  const [isFacultySpotlight, setIsFacultySpotlight] = useState(false);
  const [colorFile, setColorFile] = useState<File | null>(null);
  const [sketchFile, setSketchFile] = useState<File | null>(null);
  const colorInputRef = useRef<HTMLInputElement | null>(null);
  const sketchInputRef = useRef<HTMLInputElement | null>(null);

  const syncDrafts = useCallback((rows: TeamRow[]) => {
    const map: typeof drafts = {};
    for (const r of rows) {
      map[r.id] = {
        committeeId:
          r.department === "Faculty" && !r.committeeId
            ? "faculty"
            : r.committeeId ?? "unassigned",
        roleTitle: r.roleTitle,
        bio: r.bio ?? "",
        linkedinUrl: r.linkedinUrl ?? "",
        isFacultySpotlight: r.isFacultySpotlight,
        published: r.published,
      };
    }
    setDrafts(map);
  }, []);

  const load = useCallback(async () => {
    const [teamRes, commRes] = await Promise.all([
      adminFetch("/api/admin/team"),
      adminFetch("/api/admin/committees"),
    ]);
    if (teamRes.ok) {
      const rows = (await teamRes.json()).members ?? [];
      setMembers(rows);
      syncDrafts(rows);
    }
    if (commRes.ok) {
      setCommittees((await commRes.json()).committees ?? []);
    }
  }, [syncDrafts]);

  useEffect(() => {
    let active = true;
    Promise.all([
      adminFetch("/api/admin/team"),
      adminFetch("/api/admin/committees"),
    ]).then(async ([teamRes, commRes]) => {
      if (!active) return;
      if (teamRes.ok) {
        const rows = (await teamRes.json()).members ?? [];
        setMembers(rows);
        syncDrafts(rows);
      }
      if (commRes.ok) {
        setCommittees((await commRes.json()).committees ?? []);
      }
    });
    return () => {
      active = false;
    };
  }, [syncDrafts]);

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (committeeFilter === "faculty" && m.department !== "Faculty") return false;
      if (committeeFilter === "unassigned" && (m.committeeId || m.department === "Faculty"))
        return false;
      if (
        committeeFilter !== "all" &&
        committeeFilter !== "faculty" &&
        committeeFilter !== "unassigned" &&
        m.committeeId !== committeeFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.roleTitle.toLowerCase().includes(q) ||
        m.department.toLowerCase().includes(q)
      );
    });
  }, [members, search, committeeFilter]);

  async function uploadFile(file: File, folder: string): Promise<string | null> {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("bucket", "public-media");
    fd.append("folder", folder);
    const res = await adminFetch("/api/admin/media/upload", {
      method: "POST",
      body: fd,
    });
    const data = await res.json();
    if (!res.ok) {
      flash("err", data.error || "Upload failed.");
      return null;
    }
    return data.object.id;
  }

  async function create(e: React.FormEvent) {
    e.preventDefault();
    let colorObjectId: string | null = null;
    let sketchObjectId: string | null = null;
    if (colorFile) {
      colorObjectId = await uploadFile(colorFile, "team");
      if (!colorObjectId) return;
    }
    if (sketchFile) {
      sketchObjectId = await uploadFile(sketchFile, "faculty-sketch");
      if (!sketchObjectId) return;
    }

    const isFaculty = selectedCommittee === "faculty";
    const committeeId =
      selectedCommittee === "unassigned" || isFaculty ? null : selectedCommittee;

    const res = await adminFetch("/api/admin/team", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName,
        roleTitle,
        department: isFaculty ? "Faculty" : "Unassigned",
        committeeId,
        bio,
        isFacultySpotlight,
        colorObjectId,
        sketchObjectId,
      }),
    });
    if (!res.ok) return flash("err", "Failed to add team member.");
    setFullName("");
    setRoleTitle("Member");
    setSelectedCommittee("unassigned");
    setBio("");
    setIsFacultySpotlight(false);
    setColorFile(null);
    setSketchFile(null);
    if (colorInputRef.current) colorInputRef.current.value = "";
    if (sketchInputRef.current) sketchInputRef.current.value = "";
    await load();
    onDataChange();
    flash("ok", "Team profile saved.");
  }

  async function saveAssignment(member: TeamRow) {
    const draft = drafts[member.id];
    if (!draft) return;
    setSavingId(member.id);
    const isFaculty = draft.committeeId === "faculty";
    const committeeId =
      draft.committeeId === "unassigned" || isFaculty ? null : draft.committeeId;
    const payload = {
      committeeId,
      department: isFaculty ? "Faculty" : committeeId ? undefined : "Unassigned",
      roleTitle: draft.roleTitle,
      bio: draft.bio || null,
      linkedinUrl: draft.linkedinUrl || null,
      isFacultySpotlight: draft.isFacultySpotlight,
      published: draft.published,
    };
    const res = await adminFetch(`/api/admin/team/${member.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setSavingId(null);
    if (!res.ok) return flash("err", "Failed to save member updates.");
    await load();
    onDataChange();
    flash("ok", `Updated ${member.fullName}.`);
  }

  async function replacePortrait(
    member: TeamRow,
    kind: "color" | "sketch",
    file: File
  ) {
    setSavingId(member.id);
    const objectId = await uploadFile(
      file,
      kind === "color" ? "team" : "faculty-sketch"
    );
    if (!objectId) {
      setSavingId(null);
      return;
    }
    const res = await adminFetch(`/api/admin/team/${member.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        kind === "color"
          ? { colorObjectId: objectId }
          : { sketchObjectId: objectId }
      ),
    });
    setSavingId(null);
    if (!res.ok) return flash("err", "Could not update portrait.");
    await load();
    flash("ok", `Updated ${kind} portrait for ${member.fullName}.`);
  }

  async function remove(id: string) {
    const res = await adminFetch(`/api/admin/team/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return flash("err", data.error || "Could not remove team member.");
    }
    await load();
    onDataChange();
    flash("ok", "Team member removed.");
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {committees.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() =>
              setCommitteeFilter((prev) => (prev === c.id ? "all" : c.id))
            }
            className={`cursor-pointer border p-3 text-left transition-colors ${
              committeeFilter === c.id
                ? "border-gold-500 bg-night-800"
                : "border-ink-light/12 bg-night-900 hover:border-ink-light/30"
            }`}
          >
            <p className="font-mono text-[10px] text-gold-400 uppercase">
              CAI | {c.code}
            </p>
            <p className="mt-1 truncate text-xs font-semibold text-ink-light">
              {c.name}
            </p>
            <p className="mt-1 font-mono text-[11px] text-ink-light-muted">
              {c.memberCount} assigned
            </p>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <form
          onSubmit={create}
          className="space-y-4 border border-ink-light/12 bg-night-900 p-6 lg:col-span-4"
        >
          <h2 className="font-mono text-xs font-semibold tracking-[0.14em] text-gold-400 uppercase">
            Add Member or Faculty
          </h2>
          <input
            required
            placeholder="Full Name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
          />
          <input
            required
            placeholder="Role Title (e.g. Member, Committee Lead)"
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
            className="h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
          />
          <div>
            <label className="block font-mono text-[10px] tracking-[0.12em] text-ink-light-muted uppercase">
              Committee Assignment
            </label>
            <select
              value={selectedCommittee}
              onChange={(e) => setSelectedCommittee(e.target.value)}
              className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
            >
              <option value="unassigned">Unassigned</option>
              <option value="faculty">Faculty</option>
              {committees.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} - {c.name} ({c.subtitle})
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={3}
            placeholder="Short biography"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full border border-ink-light/20 bg-night-800 p-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
          />
          <label className="flex items-center gap-2 text-xs text-ink-light/85">
            <input
              type="checkbox"
              checked={isFacultySpotlight}
              onChange={(e) => setIsFacultySpotlight(e.target.checked)}
            />
            Feature in Homepage Faculty Spotlight
          </label>
          <div className="space-y-2 text-xs text-ink-light-muted">
            <label className="block">
              Color Portrait (JPEG/PNG/WebP):
              <input
                ref={colorInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setColorFile(e.target.files?.[0] ?? null)}
                className="mt-1 block w-full text-xs"
              />
            </label>
            <label className="block">
              B&amp;W Sketch Portrait (optional):
              <input
                ref={sketchInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => setSketchFile(e.target.files?.[0] ?? null)}
                className="mt-1 block w-full text-xs"
              />
            </label>
          </div>
          <button
            type="submit"
            className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 bg-gold-500 font-mono text-xs font-semibold tracking-[0.12em] text-night-950 uppercase transition-colors hover:bg-gold-400"
          >
            <Plus size={14} weight="bold" />
            Save Member
          </button>
        </form>

        <div className="space-y-3 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-2 border border-ink-light/12 bg-night-900 p-3">
            <div className="relative min-w-[200px] flex-1">
              <MagnifyingGlass
                size={14}
                weight="bold"
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-light-muted"
              />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search members..."
                className="h-9 w-full border border-ink-light/20 bg-night-800 pr-3 pl-9 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
              />
            </div>
            <select
              aria-label="Filter team by committee"
              value={committeeFilter}
              onChange={(e) => setCommitteeFilter(e.target.value)}
              className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
            >
              <option value="all">All ({members.length})</option>
              <option value="faculty">Faculty</option>
              <option value="unassigned">Unassigned</option>
              {committees.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} - {c.name}
                </option>
              ))}
            </select>
          </div>

          {filteredMembers.map((m) => {
            const draft = drafts[m.id] ?? {
              committeeId:
                m.department === "Faculty" && !m.committeeId
                  ? "faculty"
                  : m.committeeId ?? "unassigned",
              roleTitle: m.roleTitle,
              bio: m.bio ?? "",
              linkedinUrl: m.linkedinUrl ?? "",
              isFacultySpotlight: m.isFacultySpotlight,
              published: m.published,
            };
            const isExpanded = expandedId === m.id;
            return (
              <div
                key={m.id}
                className="space-y-3 border border-ink-light/12 bg-night-900 p-4"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-ink-light">
                        {m.fullName}
                      </p>
                      <span className="font-mono text-[10px] text-gold-400 uppercase">
                        {m.department}
                      </span>
                      {!draft.published && (
                        <span className="border border-ink-light/20 px-1.5 py-0.5 font-mono text-[9px] text-ink-light-muted uppercase">
                          Hidden
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Committee for ${m.fullName}`}
                        value={draft.committeeId}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [m.id]: { ...draft, committeeId: e.target.value },
                          }))
                        }
                        className="h-9 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
                      >
                        <option value="unassigned">Unassigned</option>
                        <option value="faculty">Faculty</option>
                        {committees.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.code} - {c.name} ({c.subtitle})
                          </option>
                        ))}
                      </select>
                      <input
                        aria-label={`Role for ${m.fullName}`}
                        value={draft.roleTitle}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [m.id]: { ...draft, roleTitle: e.target.value },
                          }))
                        }
                        className="h-9 w-full border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none sm:w-48"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedId((prev) => (prev === m.id ? null : m.id))
                        }
                        className="h-9 cursor-pointer border border-ink-light/20 px-2.5 font-mono text-[10px] text-ink-light-muted uppercase hover:border-gold-500 hover:text-gold-400"
                      >
                        {isExpanded ? "Hide Details" : "Details & Photo"}
                      </button>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      disabled={savingId === m.id}
                      onClick={() => saveAssignment(m)}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 border border-gold-500/60 bg-gold-500/15 px-3 font-mono text-[11px] font-semibold text-gold-400 uppercase transition-colors hover:bg-gold-500 hover:text-night-950 disabled:opacity-50"
                    >
                      <Check size={13} weight="bold" />
                      {savingId === m.id ? "Saving..." : "Save"}
                    </button>
                    <ConfirmDeleteButton
                      label={`Remove ${m.fullName}`}
                      onConfirm={() => remove(m.id)}
                    />
                  </div>
                </div>

                {isExpanded && (
                  <div className="space-y-3 border-t border-ink-light/10 pt-3">
                    <textarea
                      rows={2}
                      value={draft.bio}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [m.id]: { ...draft, bio: e.target.value },
                        }))
                      }
                      placeholder="Short biography"
                      className="w-full border border-ink-light/20 bg-night-800 p-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
                    />
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        value={draft.linkedinUrl}
                        onChange={(e) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [m.id]: { ...draft, linkedinUrl: e.target.value },
                          }))
                        }
                        placeholder="Profile / LinkedIn URL (https://...)"
                        className="h-9 min-w-[220px] flex-1 border border-ink-light/20 bg-night-800 px-2.5 text-xs text-ink-light focus:border-gold-500 focus:outline-none"
                      />
                      <label className="flex items-center gap-1.5 text-[11px] text-ink-light-muted">
                        <input
                          type="checkbox"
                          checked={draft.isFacultySpotlight}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [m.id]: {
                                ...draft,
                                isFacultySpotlight: e.target.checked,
                              },
                            }))
                          }
                        />
                        Spotlight
                      </label>
                      <label className="flex items-center gap-1.5 text-[11px] text-ink-light-muted">
                        <input
                          type="checkbox"
                          checked={draft.published}
                          onChange={(e) =>
                            setDrafts((prev) => ({
                              ...prev,
                              [m.id]: { ...draft, published: e.target.checked },
                            }))
                          }
                        />
                        Published
                      </label>
                    </div>
                    <div className="grid grid-cols-1 gap-3 text-[11px] text-ink-light-muted sm:grid-cols-2">
                      <label className="block border border-ink-light/12 p-2.5">
                        Replace Color Portrait:
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void replacePortrait(m, "color", f);
                            e.target.value = "";
                          }}
                          className="mt-1 block w-full text-xs"
                        />
                      </label>
                      <label className="block border border-ink-light/12 p-2.5">
                        Replace B&amp;W Sketch Portrait:
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void replacePortrait(m, "sketch", f);
                            e.target.value = "";
                          }}
                          className="mt-1 block w-full text-xs"
                        />
                      </label>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
