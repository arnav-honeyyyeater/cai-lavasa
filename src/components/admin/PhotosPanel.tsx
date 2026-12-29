"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, PencilSimple, X } from "@phosphor-icons/react";
import { adminFetch, ConfirmDeleteButton, type FlashFn } from "./admin-client";

interface PhotoRow {
  id: string;
  objectId: string | null;
  staticPath: string | null;
  caption: string;
  tag: string;
}

const TAG_OPTIONS = ["Session", "Stage", "Audience", "Field", "Team", "Venue"];

export function PhotosPanel({
  flash,
  onDataChange,
}: {
  flash: FlashFn;
  onDataChange: () => void;
}) {
  const [photos, setPhotos] = useState<PhotoRow[]>([]);
  const [caption, setCaption] = useState("");
  const [tag, setTag] = useState("Session");
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCaption, setEditCaption] = useState("");
  const [editTag, setEditTag] = useState("Session");

  const load = useCallback(async () => {
    const res = await adminFetch("/api/admin/photos");
    if (res.ok) setPhotos((await res.json()).photos ?? []);
  }, []);

  useEffect(() => {
    let active = true;
    adminFetch("/api/admin/photos")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setPhotos(data.photos ?? []);
      });
    return () => {
      active = false;
    };
  }, []);

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return flash("err", "Choose an image file first.");
    const fd = new FormData();
    fd.append("file", file);
    fd.append("bucket", "public-media");
    fd.append("folder", "events");
    const upRes = await adminFetch("/api/admin/media/upload", {
      method: "POST",
      body: fd,
    });
    const upData = await upRes.json();
    if (!upRes.ok) return flash("err", upData.error || "Upload failed.");

    const res = await adminFetch("/api/admin/photos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        objectId: upData.object.id,
        caption,
        tag,
        published: true,
      }),
    });
    if (!res.ok) return flash("err", "Could not save photo metadata.");
    setCaption("");
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    await load();
    onDataChange();
    flash("ok", "Photograph uploaded and published.");
  }

  async function saveEdit(id: string) {
    const res = await adminFetch(`/api/admin/photos/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ caption: editCaption, tag: editTag }),
    });
    if (!res.ok) return flash("err", "Could not update photo caption.");
    setEditingId(null);
    await load();
    flash("ok", "Photo details updated.");
  }

  async function remove(id: string) {
    const res = await adminFetch(`/api/admin/photos/${id}`, { method: "DELETE" });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      return flash("err", data.error || "Could not remove photograph.");
    }
    await load();
    onDataChange();
    flash("ok", "Photograph removed.");
  }

  return (
    <div className="space-y-8">
      <form
        onSubmit={upload}
        className="grid grid-cols-1 gap-4 border border-ink-light/12 bg-night-900 p-6 sm:grid-cols-12"
      >
        <div className="sm:col-span-4">
          <label className="block font-mono text-[10px] text-ink-light-muted uppercase">
            Photograph (JPEG/PNG/WebP)
          </label>
          <input
            ref={fileInputRef}
            type="file"
            required
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="mt-1.5 block w-full text-xs text-ink-light"
          />
        </div>
        <div className="sm:col-span-4">
          <label className="block font-mono text-[10px] text-ink-light-muted uppercase">
            Caption
          </label>
          <input
            required
            minLength={3}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Describe the session moment"
            className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-3 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-mono text-[10px] text-ink-light-muted uppercase">
            Tag
          </label>
          <select
            value={tag}
            onChange={(e) => setTag(e.target.value)}
            className="mt-1.5 h-10 w-full border border-ink-light/20 bg-night-800 px-2 text-sm text-ink-light focus:border-gold-500 focus:outline-none"
          >
            {TAG_OPTIONS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="flex items-end sm:col-span-2">
          <button
            type="submit"
            className="h-10 w-full cursor-pointer bg-gold-500 font-mono text-xs font-semibold tracking-[0.12em] text-night-950 uppercase transition-colors hover:bg-gold-400"
          >
            Upload
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {photos.map((p) => {
          const src = p.objectId ? `/api/media/${p.objectId}` : p.staticPath || "";
          const isEditing = editingId === p.id;
          return (
            <div key={p.id} className="border border-ink-light/12 bg-night-900 p-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={p.caption}
                className="aspect-[4/3] w-full object-cover"
              />
              {isEditing ? (
                <div className="mt-2 space-y-2">
                  <input
                    value={editCaption}
                    onChange={(e) => setEditCaption(e.target.value)}
                    className="h-8 w-full border border-ink-light/20 bg-night-800 px-2 text-xs text-ink-light"
                  />
                  <div className="flex items-center gap-1.5">
                    <select
                      value={editTag}
                      onChange={(e) => setEditTag(e.target.value)}
                      className="h-7 flex-1 border border-ink-light/20 bg-night-800 px-1.5 text-[11px] text-ink-light"
                    >
                      {TAG_OPTIONS.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => saveEdit(p.id)}
                      aria-label="Save photo edit"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center bg-gold-500 text-night-950"
                    >
                      <Check size={12} weight="bold" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      aria-label="Cancel photo edit"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center border border-ink-light/20 text-ink-light-muted"
                    >
                      <X size={12} weight="bold" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="mt-2 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="font-mono text-[10px] text-gold-400 uppercase">
                      {p.tag}
                    </span>
                    <p className="truncate text-xs text-ink-light/85">{p.caption}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(p.id);
                        setEditCaption(p.caption);
                        setEditTag(p.tag);
                      }}
                      aria-label="Edit photo caption"
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center border border-ink-light/20 text-ink-light/80 hover:border-gold-500 hover:text-gold-400"
                    >
                      <PencilSimple size={13} />
                    </button>
                    <ConfirmDeleteButton
                      compact
                      label="Delete photo"
                      onConfirm={() => remove(p.id)}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
