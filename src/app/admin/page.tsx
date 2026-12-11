"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { zipSync, strToU8 } from "fflate";
import { supabase, supabaseConfigured } from "@/lib/supabase";
import {
  AdminBrandMark,
  AdminCard,
  AdminLoginShell,
  AdminPanelShell,
  PublishedBadge,
  availableSections,
  roleLabel,
  type AdminRole,
  type AdminSectionId,
} from "@/components/admin/AdminShell";

type Role = AdminRole;
type AdminEvent = { id?: string; title: string; date: string; detail: string; venue?: string; published: boolean };
type GalleryItem = { id?: string; src: string; caption: string; tag: string; published: boolean; storagePath?: string };
type NewsletterIssue = { id?: string; slug: string; issue: string; title: string; date: string; excerpt: string; body: string[]; published: boolean };
type SocialPost = { id?: string; url: string; caption: string; postedAt: string; imageUrl: string; published: boolean };
const USERS: Record<string, { role: Role; label: string }> = {
  root: { role: "root", label: "Root — full access" },
  documentation: { role: "documentation", label: "Documentation — attendance & documents" },
  media: { role: "media", label: "Media & Graphics — events, gallery, newsletter" },
};
const EMPTY_EVENT = { id: "", title: "", date: "", detail: "", venue: "", published: true };
const EMPTY_GALLERY = { id: "", src: "", caption: "", tag: "Event", published: true };
const EMPTY_ISSUE = { id: "", slug: "", title: "", date: "", excerpt: "", body: "", published: true };
const EMPTY_SOCIAL = { id: "", url: "", caption: "", postedAt: "", imageUrl: "", published: true };
const DEMO_ROLES: Role[] = ["root", "documentation", "media"];

const load = <T,>(k: string, fb: T): T => { try { const r = localStorage.getItem(k); return r ? JSON.parse(r) : fb; } catch { return fb; } };
const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };
const download = (filename: string, blob: Blob) => {
  const href = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = href; a.download = filename; a.click();
  window.setTimeout(() => URL.revokeObjectURL(href), 1000);
};
const csvCell = (value: string) => {
  const safe = /^[\u0000-\u0020]*[=+@-]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
};
const formatBytes = (size: number) => size >= 1024 * 1024 ? `${(size / (1024 * 1024)).toFixed(1)} MiB` : `${Math.max(1, Math.round(size / 1024))} KB`;
const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "issue";

export default function AdminPage() {
  const [role, setRole] = useState<Role | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [activeSection, setActiveSection] = useState<AdminSectionId>("overview");
  const [loggingOut, setLoggingOut] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [userId, setUserId] = useState("");
  const [user, setUser] = useState("root");
  const [authEmail, setAuthEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [notice, setNotice] = useState("");
  const [busyKey, setBusyKey] = useState("");
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [evForm, setEvForm] = useState(EMPTY_EVENT);
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [galleryForm, setGalleryForm] = useState(EMPTY_GALLERY);
  const [galleryFile, setGalleryFile] = useState<File | null>(null);
  const [galleryFileError, setGalleryFileError] = useState("");
  const [issues, setIssues] = useState<NewsletterIssue[]>([]);
  const [issueForm, setIssueForm] = useState(EMPTY_ISSUE);
  const [social, setSocial] = useState<SocialPost[]>([]);
  const [socialForm, setSocialForm] = useState(EMPTY_SOCIAL);
  const [att, setAtt] = useState<{ id?: string; name: string; present: boolean; eventTitle: string }[]>([]);
  const [attName, setAttName] = useState("");
  const [attEvent, setAttEvent] = useState("");
  const [docs, setDocs] = useState<{ id?: string; name: string; size: number; type: string; storagePath?: string }[]>([]);
  const [fileError, setFileError] = useState("");
  const [uploadingDocs, setUploadingDocs] = useState(false);
  const [table, setTable] = useState<string[][]>([["Name", "Department", "AI tools used"], ["", "", ""]]);
  const [activeTableId, setActiveTableId] = useState<string | null>(null);
  const [tableTitle, setTableTitle] = useState("CAI data table");
  const [savingTable, setSavingTable] = useState(false);
  const [subs, setSubs] = useState<{ email: string; at: string }[]>([]);

  const isCloud = supabaseConfigured;
  const can = (required: Role) => role === "root" || role === required;
  const editingEvent = Boolean(evForm.id);
  const editingGallery = Boolean(galleryForm.id);
  const editingIssue = Boolean(issueForm.id);
  const editingSocial = Boolean(socialForm.id);
  const sectionLabel = useMemo(() => availableSections(role ?? "media").find((section) => section.id === activeSection)?.label ?? "Overview", [activeSection, role]);
  const publishedCount = events.filter((item) => item.published).length + gallery.filter((item) => item.published).length + issues.filter((item) => item.published).length;
  const clearMessages = () => { setErr(""); setNotice(""); };
  const showNotice = (message: string) => { setNotice(message); setErr(""); };
  const showError = (message: string) => { setErr(message); setNotice(""); };

  useEffect(() => {
    let active = true;
    const loadLocal = () => {
      setEvents(load<Partial<AdminEvent>[]>("cai-events", []).map((item) => ({ id: item.id, title: item.title || "", date: item.date || "", detail: item.detail || "", venue: item.venue || "", published: item.published ?? true })));
      setGallery(load<Partial<GalleryItem>[]>("cai-gallery", []).map((item) => ({ id: item.id, src: item.src || "", caption: item.caption || "", tag: item.tag || "Event", published: item.published ?? true, storagePath: item.storagePath })));
      setIssues(load<Partial<NewsletterIssue>[]>("cai-newsletters", []).map((item) => ({ id: item.id, slug: item.slug || slugify(item.title || "issue"), issue: item.issue || "Issue", title: item.title || "", date: item.date || "", excerpt: item.excerpt || "", body: item.body || [], published: item.published ?? true })));
      setSocial(load<Partial<SocialPost>[]>("cai-social", []).map((item) => ({ id: item.id, url: item.url || "", caption: item.caption || "", postedAt: item.postedAt || "", imageUrl: item.imageUrl || "", published: item.published ?? true })));
      setAtt(load<{ name: string; present: boolean; eventTitle?: string }[]>("cai-attendance", []).map((a) => ({ ...a, eventTitle: a.eventTitle || "General attendance" })));
      setDocs(load("cai-docs", []));
      const savedTable = load<string[][] | null>("cai-table", null);
      if (savedTable?.length && savedTable.every((row) => Array.isArray(row))) setTable(savedTable);
      setSubs(load("cai-subs", []));
    };
    const restore = async () => {
      try {
        if (!supabaseConfigured || !supabase) { loadLocal(); return; }
        const { data: { user: currentUser }, error: authError } = await supabase.auth.getUser();
        if (authError || !currentUser) return;
        const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("user_id", currentUser.id).single();
        if (!active) return;
        if (profileError || !profile || !["root", "documentation", "media"].includes(profile.role)) {
          await supabase.auth.signOut();
          setErr("This account does not have permission to use the CAI admin panel. Please contact the Centre administrator.");
          return;
        }
        setDataLoading(true); setUserId(currentUser.id); setRole(profile.role as Role); setActiveSection(profile.role === "root" ? "overview" : profile.role === "media" ? "events" : "attendance");
      } catch { if (active) setErr("Your session could not be restored. Please sign in again."); }
      finally { if (active) setAuthLoading(false); }
    };
    void restore();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const client = supabase;
    if (!role || !supabaseConfigured || !client) return;
    let active = true;
    const loadCloud = async () => {
      const [eventRes, galleryRes, issueRes, socialRes, attendanceRes, docsRes, tableRes, subsRes] = await Promise.all([
        client.from("events").select("id,title,starts_at,venue,description,published").order("starts_at", { ascending: true }),
        client.from("gallery_items").select("id,image_url,caption,event_title,published").order("sort", { ascending: true }),
        client.from("newsletters").select("id,slug,issue_label,title,excerpt,body,published_at,published").order("published_at", { ascending: false }),
        client.from("social_posts").select("id,url,caption,image_url,posted_at,published").order("posted_at", { ascending: false }),
        role === "root" || role === "documentation"
          ? client.from("attendance").select("id,event_title,student,present").order("marked_at", { ascending: false })
          : Promise.resolve({ data: [], error: null }),
        role === "root" || role === "documentation"
          ? client.from("documents").select("id,name,storage_path,size_bytes,mime").order("created_at", { ascending: false })
          : Promise.resolve({ data: [], error: null }),
        role === "root" || role === "documentation"
          ? client.from("doc_tables").select("id,title,data").order("updated_at", { ascending: false }).limit(1)
          : Promise.resolve({ data: [], error: null }),
        role === "root"
          ? client.from("subscribers").select("email,created_at").order("created_at", { ascending: false })
          : Promise.resolve({ data: [], error: null }),
      ]);
      if (!active) return;
      const firstError = [eventRes.error, galleryRes.error, issueRes.error, socialRes.error, attendanceRes.error, docsRes.error, tableRes.error]
        .find(Boolean);
      if (firstError) setErr("Some admin data could not be loaded. Please refresh the page or try again shortly.");
      setEvents((eventRes.data || []).map((e) => ({ id: e.id, title: e.title, date: e.starts_at || "", detail: e.description || "", venue: e.venue || "", published: Boolean(e.published) })));
      setGallery((galleryRes.data || []).map((p) => ({ id: p.id, src: p.image_url, caption: p.caption || "", tag: p.event_title || "Event", published: Boolean(p.published) })));
      setIssues((issueRes.data || []).map((n, i) => ({ id: n.id, slug: n.slug, issue: n.issue_label || `Issue ${String(i + 1).padStart(2, "0")}`, title: n.title, date: n.published_at?.slice(0, 10) || "", excerpt: n.excerpt || "", body: (n.body || "").split(/\n+/).filter(Boolean), published: Boolean(n.published) })));
      setSocial((socialRes.data || []).map((p) => ({ id: p.id, url: p.url, caption: p.caption || "", postedAt: p.posted_at || "", imageUrl: p.image_url || "", published: Boolean(p.published) })));
      setAtt((attendanceRes.data || []).map((a) => ({ id: a.id, name: a.student, present: a.present, eventTitle: a.event_title })));
      setDocs((docsRes.data || []).map((d) => ({ id: d.id, name: d.name, size: Number(d.size_bytes || 0), type: d.mime || "file", storagePath: d.storage_path })));
      const saved = tableRes.data?.[0];
      if (saved && Array.isArray(saved.data) && saved.data.every((row: unknown) => Array.isArray(row))) {
        setActiveTableId(saved.id); setTableTitle(saved.title); setTable(saved.data as string[][]);
      } else {
        setActiveTableId(null); setTableTitle("CAI data table");
      }
      setSubs((subsRes.data || []).map((s) => ({ email: s.email, at: s.created_at || "" })));
    };
    void loadCloud().catch(() => {
      if (active) setErr("Admin data could not be loaded. Please refresh the page or try again shortly.");
    }).finally(() => { if (active) setDataLoading(false); });
    return () => { active = false; };
  }, [role]);

  const login = async (e: React.FormEvent) => {
    e.preventDefault(); clearMessages(); setSigningIn(true);
    try {
      if (supabaseConfigured && supabase) {
        const email = authEmail.trim().toLowerCase();
        if (!email) { showError("Enter the email address assigned to your CAI admin account."); return; }
        const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password: pw });
        if (authError || !data.user) { showError("Sign-in failed. Check your email and password, then try again."); return; }
        const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("user_id", data.user.id).single();
        if (profileError || !profile || !["root", "documentation", "media"].includes(profile.role)) {
          await supabase.auth.signOut(); showError("This account does not have permission to use the CAI admin panel. Please contact the Centre administrator."); return;
        }
        setDataLoading(true); setUserId(data.user.id); setRole(profile.role as Role); setActiveSection(profile.role === "root" ? "overview" : profile.role === "media" ? "events" : "attendance"); setPw(""); return;
      }
      const response = await fetch("/api/demo-login", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ username: user, password: pw }),
      });
      const result = await response.json();
      if (!response.ok) { showError(result.error || "Sign-in failed. Check the password and try again."); return; }
      const nextRole = result.role as Role;
      setRole(nextRole); setActiveSection(nextRole === "root" ? "overview" : nextRole === "media" ? "events" : "attendance"); setPw("");
    } catch { showError("Could not sign in. Check your connection and try again."); }
    finally { setSigningIn(false); }
  };
  const logout = async () => {
    setLoggingOut(true);
    try {
      if (supabaseConfigured && supabase) await supabase.auth.signOut();
      setRole(null); setUserId(""); setDataLoading(false); setActiveSection("overview"); setPw(""); clearMessages();
    } catch {
      showError("Sign-out could not be completed. Please try again.");
    } finally { setLoggingOut(false); }
  };
  const changeSection = (section: AdminSectionId) => {
    setActiveSection(section);
    setErr(""); setNotice("");
  };
  const openOverviewSection = (section: AdminSectionId) => setActiveSection(section);

  const saveEvent = async (e: React.FormEvent) => {
    e.preventDefault(); clearMessages();
    if (!evForm.title.trim()) { showError("Add an event title before saving."); return; }
    setBusyKey("event-save");
    try {
      const payload = { title: evForm.title.trim(), starts_at: evForm.date || null, venue: evForm.venue.trim() || null, description: evForm.detail.trim(), published: evForm.published };
      if (supabaseConfigured && supabase) {
        if (evForm.id) {
          const { data: updated, error } = await supabase.from("events").update(payload).eq("id", evForm.id).select("id,title,starts_at,venue,description,published").single();
          if (error || !updated) { showError("This event could not be saved. Please try again."); return; }
          setEvents((current) => current.map((item) => item.id === updated.id ? { id: updated.id, title: updated.title, date: updated.starts_at || "", detail: updated.description || "", venue: updated.venue || "", published: Boolean(updated.published) } : item).sort((a, b) => a.date.localeCompare(b.date)));
          showNotice("Event updated.");
        } else {
          const { data: created, error } = await supabase.from("events").insert(payload).select("id,title,starts_at,venue,description,published").single();
          if (error || !created) { showError("This event could not be saved. Please try again."); return; }
          setEvents((current) => [...current, { id: created.id, title: created.title, date: created.starts_at || "", detail: created.description || "", venue: created.venue || "", published: Boolean(created.published) }].sort((a, b) => a.date.localeCompare(b.date)));
          showNotice(evForm.published ? "Event published to the homepage." : "Event saved as a draft.");
        }
      } else {
        const saved: AdminEvent = { id: evForm.id || crypto.randomUUID(), title: payload.title, date: evForm.date, detail: payload.description, venue: evForm.venue.trim(), published: evForm.published };
        const next = evForm.id ? events.map((item) => item.id === saved.id ? saved : item) : [saved, ...events];
        setEvents(next); save("cai-events", next); showNotice(evForm.published ? "Event published in this preview." : "Event saved as a draft in this preview.");
      }
      setEvForm(EMPTY_EVENT);
    } finally { setBusyKey(""); }
  };
  const editEvent = (item: AdminEvent) => { setEvForm({ id: item.id || "", title: item.title, date: item.date, detail: item.detail, venue: item.venue || "", published: item.published }); clearMessages(); };
  const toggleEventPublished = async (item: AdminEvent) => {
    if (!item.id) return;
    setBusyKey(`event-${item.id}`);
    try {
      if (supabaseConfigured && supabase) {
        const { data: updated, error } = await supabase.from("events").update({ published: !item.published }).eq("id", item.id).select("id,published").single();
        if (error || !updated) { showError("Publication status could not be updated. Please try again."); return; }
        setEvents((current) => current.map((entry) => entry.id === item.id ? { ...entry, published: Boolean(updated.published) } : entry));
      } else {
        const next = events.map((entry) => entry.id === item.id ? { ...entry, published: !entry.published } : entry);
        setEvents(next); save("cai-events", next);
      }
      showNotice(item.published ? "Event moved to draft." : "Event published.");
    } finally { setBusyKey(""); }
  };
  const removeEvent = async (item: AdminEvent) => {
    if (!window.confirm(`Remove "${item.title}"? This cannot be undone.`)) return;
    setBusyKey(`event-remove-${item.id || item.title}`);
    try {
      if (supabaseConfigured && supabase && item.id) {
        const { data: removed, error } = await supabase.from("events").delete().eq("id", item.id).select("id").single();
        if (error || !removed) { showError("This event could not be removed. Please try again."); return; }
      }
      const next = events.filter((entry) => entry !== item);
      setEvents(next); if (!supabaseConfigured) save("cai-events", next);
      if (evForm.id === item.id) setEvForm(EMPTY_EVENT);
      showNotice("Event removed.");
    } finally { setBusyKey(""); }
  };
  const onGalleryFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] || null;
    setGalleryFileError("");
    if (!file) { setGalleryFile(null); return; }
    if (!file.type.startsWith("image/")) { setGalleryFileError("Choose an image file to upload."); setGalleryFile(null); event.target.value = ""; return; }
    if (file.size > 20 * 1024 * 1024) { setGalleryFileError("Image must be 20 MiB or smaller."); setGalleryFile(null); event.target.value = ""; return; }
    setGalleryFile(file);
  };
  const saveGallery = async (e: React.FormEvent) => {
    e.preventDefault(); clearMessages(); setGalleryFileError("");
    if (!galleryForm.caption.trim()) { showError("Add a caption before saving this photo."); return; }
    const uploadedFile = galleryFile;
    let imageUrl = galleryForm.src.trim();
    let storagePath: string | undefined;
    setBusyKey("gallery-save");
    try {
      if (supabaseConfigured && supabase && uploadedFile) {
        const safeName = uploadedFile.name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(-120) || "photo.jpg";
        storagePath = `uploads/${crypto.randomUUID()}-${safeName}`;
        const { data, error } = await supabase.storage.from("gallery").upload(storagePath, uploadedFile, { contentType: uploadedFile.type, upsert: false });
        if (error || !data) { showError("The image could not be uploaded. Please try again."); return; }
        imageUrl = supabase.storage.from("gallery").getPublicUrl(data.path).data.publicUrl;
      } else if (imageUrl) {
        try {
          const parsed = new URL(imageUrl);
          if (parsed.protocol !== "https:") throw new Error();
          imageUrl = parsed.toString();
        } catch { showError("Enter a valid HTTPS image URL or upload an image file."); return; }
      } else if (!galleryForm.id) {
        showError("Upload an image or add an HTTPS image URL."); return;
      }
      const payload = { image_url: imageUrl, caption: galleryForm.caption.trim(), event_title: galleryForm.tag.trim() || "Event", published: galleryForm.published };
      if (supabaseConfigured && supabase) {
        if (galleryForm.id) {
          const { data: updated, error } = await supabase.from("gallery_items").update(payload).eq("id", galleryForm.id).select("id,image_url,caption,event_title,published").single();
          if (error || !updated) { showError("This gallery photo could not be saved. Please try again."); return; }
          setGallery((current) => current.map((item) => item.id === updated.id ? { id: updated.id, src: updated.image_url, caption: updated.caption || "", tag: updated.event_title || "Event", published: Boolean(updated.published), storagePath } : item));
          showNotice("Gallery photo updated.");
        } else {
          const { data: created, error } = await supabase.from("gallery_items").insert({ ...payload, sort: gallery.length }).select("id,image_url,caption,event_title,published").single();
          if (error || !created) {
            if (storagePath) await supabase.storage.from("gallery").remove([storagePath]);
            showError("This gallery photo could not be saved. Please try again."); return;
          }
          setGallery((current) => [{ id: created.id, src: created.image_url, caption: created.caption || "", tag: created.event_title || "Event", published: Boolean(created.published), storagePath }, ...current]);
          showNotice(galleryForm.published ? "Gallery photo published." : "Gallery photo saved as a draft.");
        }
      } else {
        const saved: GalleryItem = { id: galleryForm.id || crypto.randomUUID(), src: imageUrl, caption: payload.caption, tag: payload.event_title, published: galleryForm.published, storagePath };
        const next = galleryForm.id ? gallery.map((item) => item.id === saved.id ? saved : item) : [saved, ...gallery];
        setGallery(next); save("cai-gallery", next); showNotice(galleryForm.published ? "Gallery photo published in this preview." : "Gallery photo saved as a draft in this preview.");
      }
      setGalleryForm(EMPTY_GALLERY); setGalleryFile(null);
    } finally { setBusyKey(""); }
  };
  const editGallery = (item: GalleryItem) => { setGalleryForm({ id: item.id || "", src: item.src, caption: item.caption, tag: item.tag, published: item.published }); setGalleryFile(null); setGalleryFileError(""); clearMessages(); };
  const toggleGalleryPublished = async (item: GalleryItem) => {
    if (!item.id) return;
    setBusyKey(`gallery-${item.id}`);
    try {
      if (supabaseConfigured && supabase) {
        const { data: updated, error } = await supabase.from("gallery_items").update({ published: !item.published }).eq("id", item.id).select("id,published").single();
        if (error || !updated) { showError("Publication status could not be updated. Please try again."); return; }
        setGallery((current) => current.map((entry) => entry.id === item.id ? { ...entry, published: Boolean(updated.published) } : entry));
      } else {
        const next = gallery.map((entry) => entry.id === item.id ? { ...entry, published: !entry.published } : entry);
        setGallery(next); save("cai-gallery", next);
      }
      showNotice(item.published ? "Gallery photo moved to draft." : "Gallery photo published.");
    } finally { setBusyKey(""); }
  };
  const removeGallery = async (item: GalleryItem) => {
    if (!window.confirm(`Remove this gallery photo? This cannot be undone.`)) return;
    setBusyKey(`gallery-remove-${item.id || item.src}`);
    try {
      if (supabaseConfigured && supabase && item.id) {
        const { data: removed, error } = await supabase.from("gallery_items").delete().eq("id", item.id).select("id").single();
        if (error || !removed) { showError("This gallery photo could not be removed. Please try again."); return; }
      }
      const next = gallery.filter((entry) => entry !== item);
      setGallery(next); if (!supabaseConfigured) save("cai-gallery", next);
      if (galleryForm.id === item.id) { setGalleryForm(EMPTY_GALLERY); setGalleryFile(null); }
      showNotice("Gallery photo removed.");
    } finally { setBusyKey(""); }
  };
  const saveIssue = async (e: React.FormEvent) => {
    e.preventDefault(); clearMessages();
    if (!issueForm.title.trim() || !issueForm.excerpt.trim() || !issueForm.date) { showError("Add a headline, summary, and issue date before saving."); return; }
    setBusyKey("issue-save");
    try {
      const body = issueForm.body.split(/\n+/).filter(Boolean);
      const existing = issueForm.id ? issues.find((item) => item.id === issueForm.id) : undefined;
      const slug = existing?.slug || `${slugify(issueForm.title)}-${Date.now().toString(36)}`;
      const issue = existing?.issue || `Issue ${String(issues.length + 1).padStart(2, "0")}`;
      const payload = { slug, issue_label: issue, title: issueForm.title.trim(), excerpt: issueForm.excerpt.trim(), body: body.join("\n"), published_at: issueForm.date ? `${issueForm.date}T12:00:00.000Z` : null, published: issueForm.published };
      if (supabaseConfigured && supabase) {
        const query = issueForm.id
          ? supabase.from("newsletters").update(payload).eq("id", issueForm.id)
          : supabase.from("newsletters").insert(payload);
        const { data: saved, error } = await query.select("id,slug,issue_label,title,excerpt,body,published_at,published").single();
        if (error || !saved) { showError("This newsletter issue could not be saved. Please try again."); return; }
        const savedIssue: NewsletterIssue = { id: saved.id, slug: saved.slug, issue: saved.issue_label || issue, title: saved.title, date: saved.published_at?.slice(0, 10) || issueForm.date, excerpt: saved.excerpt || "", body: (saved.body || "").split(/\n+/).filter(Boolean), published: Boolean(saved.published) };
        setIssues((current) => issueForm.id ? current.map((item) => item.id === savedIssue.id ? savedIssue : item) : [savedIssue, ...current]);
        showNotice(issueForm.published ? "Newsletter issue published." : "Newsletter issue saved as a draft.");
      } else {
        const savedIssue: NewsletterIssue = { ...existing, id: issueForm.id || crypto.randomUUID(), slug: issueForm.slug || slug, issue, title: payload.title, date: issueForm.date, excerpt: payload.excerpt, body, published: issueForm.published };
        const next = issueForm.id ? issues.map((item) => item.id === savedIssue.id ? savedIssue : item) : [savedIssue, ...issues];
        setIssues(next); save("cai-newsletters", next); showNotice(issueForm.published ? "Newsletter issue published in this preview." : "Newsletter issue saved as a draft in this preview.");
      }
      setIssueForm(EMPTY_ISSUE);
    } finally { setBusyKey(""); }
  };
  const editIssue = (item: NewsletterIssue) => { setIssueForm({ id: item.id || "", slug: item.slug, title: item.title, date: item.date, excerpt: item.excerpt, body: item.body.join("\n\n"), published: item.published }); clearMessages(); };
  const toggleIssuePublished = async (item: NewsletterIssue) => {
    if (!item.id) return;
    setBusyKey(`issue-${item.id}`);
    try {
      if (supabaseConfigured && supabase) {
        const { data: updated, error } = await supabase.from("newsletters").update({ published: !item.published }).eq("id", item.id).select("id,published").single();
        if (error || !updated) { showError("Publication status could not be updated. Please try again."); return; }
        setIssues((current) => current.map((entry) => entry.id === item.id ? { ...entry, published: Boolean(updated.published) } : entry));
      } else {
        const next = issues.map((entry) => entry.id === item.id ? { ...entry, published: !entry.published } : entry);
        setIssues(next); save("cai-newsletters", next);
      }
      showNotice(item.published ? "Newsletter moved to draft." : "Newsletter published.");
    } finally { setBusyKey(""); }
  };
  const removeIssue = async (item: NewsletterIssue) => {
    if (!window.confirm(`Remove "${item.title}"? This cannot be undone.`)) return;
    setBusyKey(`issue-remove-${item.id || item.slug}`);
    try {
      if (supabaseConfigured && supabase && item.id) {
        const { data: removed, error } = await supabase.from("newsletters").delete().eq("id", item.id).select("id").single();
        if (error || !removed) { showError("This newsletter issue could not be removed. Please try again."); return; }
      }
      const next = issues.filter((entry) => entry !== item);
      setIssues(next); if (!supabaseConfigured) save("cai-newsletters", next);
      if (issueForm.id === item.id) setIssueForm(EMPTY_ISSUE);
      showNotice("Newsletter issue removed.");
    } finally { setBusyKey(""); }
  };
  const saveSocialPost = async (e: React.FormEvent) => {
    e.preventDefault(); clearMessages();
    let payload: { platform: string; url: string; caption: string; image_url: string | null; posted_at: string | null; published: boolean };
    try {
      const u = new URL(socialForm.url);
      if (u.protocol !== "https:" || !/(^|\.)instagram\.com$/i.test(u.hostname) || !/^\/(p|reel|tv)\//.test(u.pathname)) throw new Error();
      if (socialForm.imageUrl) { const image = new URL(socialForm.imageUrl); if (image.protocol !== "https:") throw new Error(); }
      payload = { platform: "instagram", url: u.toString(), caption: socialForm.caption.trim(), image_url: socialForm.imageUrl || null, posted_at: socialForm.postedAt ? `${socialForm.postedAt}T12:00:00.000Z` : null, published: socialForm.published };
    } catch { showError("Use an HTTPS Instagram post or reel URL. A preview image URL must also use HTTPS."); return; }
    setBusyKey("social-save");
    try {
      if (supabaseConfigured && supabase) {
        const query = socialForm.id
          ? supabase.from("social_posts").update(payload).eq("id", socialForm.id)
          : supabase.from("social_posts").insert(payload);
        const { data: saved, error } = await query.select("id,url,caption,image_url,posted_at,published").single();
        if (error || !saved) { showError("This Instagram post could not be saved. Please try again."); return; }
        const savedPost: SocialPost = { id: saved.id, url: saved.url, caption: saved.caption || "", postedAt: saved.posted_at?.slice(0, 10) || socialForm.postedAt, imageUrl: saved.image_url || "", published: Boolean(saved.published) };
        setSocial((current) => socialForm.id ? current.map((item) => item.id === savedPost.id ? savedPost : item) : [savedPost, ...current]);
        showNotice(socialForm.published ? "Instagram post published." : "Instagram post saved as a draft.");
      } else {
        const savedPost: SocialPost = { id: socialForm.id || crypto.randomUUID(), url: payload.url, caption: payload.caption, postedAt: socialForm.postedAt, imageUrl: payload.image_url || "", published: payload.published };
        const next = socialForm.id ? social.map((item) => item.id === savedPost.id ? savedPost : item) : [savedPost, ...social];
        setSocial(next); save("cai-social", next); showNotice(socialForm.published ? "Instagram post published in this preview." : "Instagram post saved as a draft in this preview.");
      }
      setSocialForm(EMPTY_SOCIAL);
    } finally { setBusyKey(""); }
  };
  const editSocialPost = (item: SocialPost) => { setSocialForm({ id: item.id || "", url: item.url, caption: item.caption, postedAt: item.postedAt, imageUrl: item.imageUrl, published: item.published }); clearMessages(); };
  const toggleSocialPublished = async (item: SocialPost) => {
    if (!item.id) return;
    setBusyKey(`social-${item.id}`);
    try {
      if (supabaseConfigured && supabase) {
        const { data: updated, error } = await supabase.from("social_posts").update({ published: !item.published }).eq("id", item.id).select("id,published").single();
        if (error || !updated) { showError("Publication status could not be updated. Please try again."); return; }
        setSocial((current) => current.map((entry) => entry.id === item.id ? { ...entry, published: Boolean(updated.published) } : entry));
      } else {
        const next = social.map((entry) => entry.id === item.id ? { ...entry, published: !entry.published } : entry);
        setSocial(next); save("cai-social", next);
      }
      showNotice(item.published ? "Instagram post moved to draft." : "Instagram post published.");
    } finally { setBusyKey(""); }
  };
  const removeSocialPost = async (item: SocialPost) => {
    if (!window.confirm(`Remove this Instagram post from CAI Lavasa? This cannot be undone.`)) return;
    setBusyKey(`social-remove-${item.id || item.url}`);
    try {
      if (supabaseConfigured && supabase && item.id) {
        const { data: removed, error } = await supabase.from("social_posts").delete().eq("id", item.id).select("id").single();
        if (error || !removed) { showError("This Instagram post could not be removed. Please try again."); return; }
      }
      const next = social.filter((entry) => entry !== item);
      setSocial(next); if (!supabaseConfigured) save("cai-social", next);
      if (socialForm.id === item.id) setSocialForm(EMPTY_SOCIAL);
      showNotice("Instagram post removed.");
    } finally { setBusyKey(""); }
  };
  const addAtt = async (e: React.FormEvent) => {
    e.preventDefault(); clearMessages();
    if (!attName.trim()) { showError("Add a student name or register number before marking attendance."); return; }
    setBusyKey("attendance-save");
    const eventTitle = attEvent.trim() || "General attendance";
    try {
      if (supabaseConfigured && supabase) {
        const { data: created, error } = await supabase.from("attendance").insert({ event_title: eventTitle, student: attName.trim(), present: true, marked_by: userId || null }).select("id,event_title,student,present").single();
        if (error || !created) { showError("Attendance could not be saved. Please try again."); return; }
        setAtt((current) => [{ id: created.id, name: created.student, present: created.present, eventTitle: created.event_title }, ...current]);
        showNotice("Attendance marked present.");
      } else {
        const next = [...att, { name: attName.trim(), present: true, eventTitle }]; setAtt(next); save("cai-attendance", next); showNotice("Attendance marked present in this preview.");
      }
      setAttName("");
    } finally { setBusyKey(""); }
  };
  const toggleAttendance = async (item: (typeof att)[number]) => {
    if (!item.id && isCloud) return;
    const localId = item.id || `${item.name}-${item.eventTitle}`;
    setBusyKey(`attendance-${localId}`); clearMessages();
    try {
      if (supabaseConfigured && supabase && item.id) {
        const { data: updated, error } = await supabase.from("attendance").update({ present: !item.present }).eq("id", item.id).select("id,present").single();
        if (error || !updated) { showError("Attendance could not be updated. Please try again."); return; }
      }
      const next = att.map((entry) => entry === item ? { ...entry, present: !entry.present } : entry);
      setAtt(next); if (!supabaseConfigured) save("cai-attendance", next);
      showNotice(`${item.name} marked ${item.present ? "absent" : "present"}.`);
    } finally { setBusyKey(""); }
  };
  const exportAttendance = () => {
    const csv = [["Event", "Name", "Status"], ...att.map((a) => [a.eventTitle, a.name, a.present ? "Present" : "Absent"])].map((r) => r.map(csvCell).join(",")).join("\n");
    download("cai-attendance.csv", new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
  };
  const removeDoc = async (item: (typeof docs)[number]) => {
    if (!window.confirm(`Remove "${item.name}"? This cannot be undone.`)) return;
    setBusyKey(`doc-remove-${item.id || item.name}`); clearMessages();
    try {
      if (supabaseConfigured && supabase && item.id) {
        if (item.storagePath) {
          const { error } = await supabase.storage.from("documents").remove([item.storagePath]);
          if (error) { showError("This file could not be removed. Please try again."); return; }
        }
        const { data: removed, error } = await supabase.from("documents").delete().eq("id", item.id).select("id").single();
        if (error || !removed) { showError("This file record could not be removed. Please try again."); return; }
      }
      const next = docs.filter((entry) => entry !== item); setDocs(next);
      if (!supabaseConfigured) save("cai-docs", next);
      showNotice("Document removed.");
    } finally { setBusyKey(""); }
  };
  const openDocument = async (item: typeof docs[number]) => {
    if (!supabase || !item.storagePath) return;
    setBusyKey(`doc-open-${item.id || item.name}`); clearMessages();
    try {
      const { data, error } = await supabase.storage.from("documents").createSignedUrl(item.storagePath, 60);
      if (error || !data?.signedUrl) { showError("A secure download link could not be created. Please try again."); return; }
      window.location.assign(data.signedUrl);
    } finally { setBusyKey(""); }
  };
  const onFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadingDocs(true); clearMessages();
    const files = [...(e.target.files || [])];
    const limit = 100 * 1024 * 1024;
    const accepted = files.filter((file) => file.size <= limit);
    const rejected = files.filter((file) => file.size > limit).map((file) => file.name);
    const errors: string[] = [];
    if (rejected.length) errors.push(`Each file must be 100 MiB or smaller. Not added: ${rejected.join(", ")}`);
    if (supabaseConfigured && supabase) {
      if (!userId) errors.push("Your session has expired. Sign in again before uploading.");
      const added: typeof docs = [];
      for (const file of userId ? accepted : []) {
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(-120) || "document";
        const path = `${userId}/${crypto.randomUUID()}-${safeName}`;
        const { data, error } = await supabase.storage.from("documents").upload(path, file, { upsert: false, contentType: file.type || "application/octet-stream" });
        if (error || !data) { errors.push(`${file.name} could not be uploaded.`); continue; }
        const { data: record, error: recordError } = await supabase.from("documents").insert({ name: file.name, storage_path: data.path, size_bytes: file.size, mime: file.type || "file", uploaded_by: userId }).select("id,name,storage_path,size_bytes,mime").single();
        if (recordError || !record) {
          await supabase.storage.from("documents").remove([data.path]);
          errors.push(`${file.name} was uploaded but its record could not be saved.`); continue;
        }
        added.push({ id: record.id, name: record.name, size: Number(record.size_bytes), type: record.mime || "file", storagePath: record.storage_path });
      }
      if (added.length) setDocs([...added, ...docs]);
    } else if (accepted.length) {
      const next = [...docs, ...accepted.map((f) => ({ name: f.name, size: f.size, type: f.type || "file" }))];
      setDocs(next); save("cai-docs", next);
    }
    setFileError(errors.join(" "));
    if (!errors.length && accepted.length) showNotice(accepted.length === 1 ? "Document uploaded." : `${accepted.length} documents uploaded.`);
    setUploadingDocs(false);
    e.target.value = "";
  };
  const exportCsv = () => {
    const csv = table.map((r) => r.map(csvCell).join(",")).join("\n");
    download("cai-table.csv", new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
  };
  const exportXlsx = () => {
    const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\"/g, "&quot;").replace(/'/g, "&apos;");
    const col = (n: number) => { let s = ""; for (let x = n + 1; x; x = Math.floor((x - 1) / 26)) s = String.fromCharCode(65 + (x - 1) % 26) + s; return s; };
    const rows = table.map((row, r) => `<row r="${r + 1}">${row.map((v, c) => `<c r="${col(c)}${r + 1}" t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`).join("")}</row>`).join("");
    const files = {
      "[Content_Types].xml": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`),
      "_rels/.rels": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`),
      "xl/workbook.xml": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="CAI Data" sheetId="1" r:id="rId1"/></sheets></workbook>`),
      "xl/_rels/workbook.xml.rels": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`),
      "xl/worksheets/sheet1.xml": strToU8(`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows}</sheetData></worksheet>`),
    };
    const bytes = zipSync(files);
    download("cai-table.xlsx", new Blob([bytes.slice().buffer as ArrayBuffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  };
  const exportPdf = () => {
    const doc = new jsPDF({ orientation: table[0].length > 5 ? "landscape" : "portrait" });
    autoTable(doc, { head: [table[0]], body: table.slice(1), styles: { fontSize: 9 }, theme: "grid" });
    doc.save("cai-table.pdf");
  };

  const saveTable = async () => {
    clearMessages(); setSavingTable(true);
    const title = tableTitle.trim() || "CAI data table";
    try {
      if (supabaseConfigured && supabase) {
        if (activeTableId) {
          const { data: updated, error } = await supabase.from("doc_tables").update({ title, data: table, updated_at: new Date().toISOString() }).eq("id", activeTableId).select("id").single();
          if (error || !updated) { showError("This table could not be saved. Please try again."); return; }
        } else {
          const { data, error } = await supabase.from("doc_tables").insert({ title, data: table, created_by: userId || null }).select("id,title,data,updated_at").single();
          if (error || !data) { showError("This table could not be saved. Please try again."); return; }
          setActiveTableId(data.id); setTableTitle(data.title);
        }
        save("cai-table", table);
        showNotice("Table saved.");
      } else {
        save("cai-table", table); showNotice("Table saved in this preview.");
      }
    } finally { setSavingTable(false); }
  };
  const addTableColumn = () => setTable(table.map((row) => [...row, ""]));
  if (authLoading) {
    return (
      <AdminLoginShell>
        <Link href="/" className="admin-back">← Back to site</Link>
        <AdminBrandMark className="admin-login-mark" />
        <p className="admin-kicker">Centre for Artificial Intelligence · Lavasa</p>
        <h1>CAI Admin</h1>
        <div className="admin-skeleton-card" role="status" aria-live="polite" aria-label="Loading admin session">
          <span className="sr-only">Checking your CAI admin session…</span>
        </div>
      </AdminLoginShell>
    );
  }

  if (!role) {
    const demoAvailable = !supabaseConfigured && process.env.NODE_ENV === "development";
    return (
      <AdminLoginShell>
        <Link href="/" className="admin-back">← Back to site</Link>
        <AdminBrandMark className="admin-login-mark" />
        <p className="admin-kicker">Centre for Artificial Intelligence · Lavasa</p>
        <h1>Admin sign in</h1>
        <p className="admin-muted">Sign in with the account assigned to your CAI role.</p>
        {demoAvailable ? (
          <p className="admin-note" role="note">Local preview only: sign in with a demo role. Data stays in this browser.</p>
        ) : null}
        {!supabaseConfigured && process.env.NODE_ENV === "production" ? (
          <p className="admin-note" role="status">Online admin sign-in is not connected yet. Please try again later.</p>
        ) : null}
        {(supabaseConfigured || demoAvailable) ? (
          <>
            <form onSubmit={login} className="admin-form" aria-busy={signingIn}>
              {supabaseConfigured ? (
                <div>
                  <label htmlFor="auth-email">Account email</label>
                  <input id="auth-email" type="email" required value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} className="admin-input" autoComplete="username" inputMode="email" disabled={signingIn} />
                </div>
              ) : (
                <div>
                  <label htmlFor="demo-role">Demo role</label>
                  <select id="demo-role" value={user} onChange={(e) => { setUser(e.target.value); setPw(""); }} disabled={signingIn}>
                    {DEMO_ROLES.map((demoRole) => <option key={demoRole} value={demoRole}>{roleLabel(demoRole)}</option>)}
                  </select>
                </div>
              )}
              <div>
                <label htmlFor="admin-password">Password</label>
                <input id="admin-password" type="password" required value={pw} onChange={(e) => setPw(e.target.value)} className="admin-input" autoComplete="current-password" disabled={signingIn} />
              </div>
              {err ? <p role="alert" className="admin-alert">{err}</p> : null}
              <button type="submit" className="admin-primary w-full" disabled={signingIn}>
                {signingIn ? "Signing in…" : supabaseConfigured ? "Sign in" : `Sign in as ${USERS[user]?.label.split(" —")[0]}`}
              </button>
            </form>
            <p className="fine" style={{ marginTop: 18 }}>Use the email assigned to your role. Access is checked against your CAI admin profile.</p>
          </>
        ) : null}
      </AdminLoginShell>
    );
  }

  return (
    <AdminPanelShell role={role} activeSection={activeSection} onSectionChange={changeSection} onLogout={logout} loggingOut={loggingOut}>
      <div className="admin-main-head">
        <p className="admin-kicker">{roleLabel(role)} panel</p>
        <h1>{sectionLabel}</h1>
        <p className="admin-muted">{isCloud ? "Changes save to the shared CAI project and appear on the public site when published." : "Local preview: changes are stored in this browser only."}</p>
      </div>
      {dataLoading ? <p role="status" aria-live="polite" className="admin-muted">Loading CAI data…</p> : null}
      {err ? <p role="alert" className="admin-alert">{err}</p> : null}
      {notice ? <p role="status" className="admin-success">{notice}</p> : null}

      {activeSection === "overview" && role === "root" ? (
        <>
          <AdminCard title="Centre at a glance" description="A quick view of the content currently managed by the Centre.">
            <div className="admin-stats">
              <div className="admin-stat"><strong>{publishedCount}</strong><span>Published items across events, gallery, and newsletters</span></div>
              <div className="admin-stat"><strong>{events.length}</strong><span>Events in the calendar, including drafts</span></div>
              <div className="admin-stat"><strong>{subs.length}</strong><span>Newsletter subscribers{isCloud ? "" : " in this preview"}</span></div>
            </div>
            <div className="admin-actions">
              <button type="button" className="admin-primary small" onClick={() => openOverviewSection("events")}>Manage events</button>
              <button type="button" className="admin-secondary" onClick={() => openOverviewSection("gallery")}>Manage gallery</button>
              <button type="button" className="admin-secondary" onClick={() => openOverviewSection("newsletters")}>Manage newsletters</button>
              <button type="button" className="admin-secondary" onClick={() => openOverviewSection("subscribers")}>View subscribers</button>
            </div>
          </AdminCard>
          <AdminCard title="Accounts and access" description="Passwords are managed by the project owner. Staff sign in with unique, strong passwords.">
            <div className="admin-list">
              <div className="admin-row"><div className="admin-row-main"><strong>Root</strong><p>Full access, including subscribers and all content areas.</p></div><span className="admin-badge">All sections</span></div>
              <div className="admin-row"><div className="admin-row-main"><strong>Media &amp; Graphics</strong><p>Events, gallery, newsletters, and Instagram posts.</p></div><span className="admin-badge">Public content</span></div>
              <div className="admin-row"><div className="admin-row-main"><strong>Documentation</strong><p>Attendance, private documents, and data tables.</p></div><span className="admin-badge">Records</span></div>
            </div>
          </AdminCard>
        </>
      ) : null}

      {activeSection === "events" && can("media") ? (
        <AdminCard
          title={editingEvent ? "Edit event" : "Events"}
          description="Create a programme, save it as a draft, or publish it to the public calendar. Dates appear only when you set them."
          action={editingEvent ? <button type="button" className="admin-secondary" onClick={() => setEvForm(EMPTY_EVENT)} disabled={busyKey === "event-save"}>Cancel edit</button> : undefined}
        >
          <form onSubmit={saveEvent} className="admin-form" aria-busy={busyKey === "event-save"}>
            <div className="admin-fields">
              <div className="admin-field"><span id="evt-label">Event title</span><input id="evt" aria-labelledby="evt-label" required value={evForm.title} onChange={(e) => setEvForm({ ...evForm, title: e.target.value })} placeholder="AI bootcamp" disabled={busyKey === "event-save"} /></div>
              <div className="admin-field"><span id="evd-label">Date (optional until confirmed)</span><input id="evd" aria-labelledby="evd-label" type="date" value={evForm.date} onChange={(e) => setEvForm({ ...evForm, date: e.target.value })} disabled={busyKey === "event-save"} /></div>
              <div className="admin-field"><span id="evvenue-label">Venue</span><input id="evvenue" aria-labelledby="evvenue-label" value={evForm.venue} onChange={(e) => setEvForm({ ...evForm, venue: e.target.value })} placeholder="Innovation Centre, Lavasa" disabled={busyKey === "event-save"} /></div>
              <div className="admin-field"><label className="admin-check" htmlFor="ev-published"><input id="ev-published" type="checkbox" checked={evForm.published} onChange={(e) => setEvForm({ ...evForm, published: e.target.checked })} disabled={busyKey === "event-save"} />Publish to homepage</label></div>
              <div className="admin-field wide"><label htmlFor="evx">Details</label><textarea id="evx" value={evForm.detail} onChange={(e) => setEvForm({ ...evForm, detail: e.target.value })} placeholder="Who can join, what to bring, and programme notes…" disabled={busyKey === "event-save"} /></div>
            </div>
            <div className="admin-actions">
              <button type="submit" className="admin-primary" disabled={busyKey === "event-save"}>{busyKey === "event-save" ? "Saving…" : editingEvent ? "Save event" : evForm.published ? "Publish event" : "Save draft"}</button>
              {editingEvent ? <button type="button" className="admin-secondary" onClick={() => setEvForm(EMPTY_EVENT)} disabled={busyKey === "event-save"}>Cancel</button> : null}
            </div>
          </form>
          <div className="admin-list" aria-label="Events list">
            {events.length ? events.map((item) => (
              <div className="admin-row" key={item.id || item.title}>
                <div className="admin-row-main"><strong>{item.title}</strong><p>{[item.date || "Date to be announced", item.venue || "CHRIST Lavasa", item.detail].filter(Boolean).join(" · ")}</p></div>
                <div className="admin-row-actions">
                  <PublishedBadge published={item.published} />
                  <button type="button" className="admin-text-button" onClick={() => editEvent(item)} disabled={busyKey !== ""}>Edit</button>
                  <button type="button" className="admin-text-button" onClick={() => toggleEventPublished(item)} disabled={busyKey !== ""}>{item.published ? "Move to draft" : "Publish"}</button>
                  <button type="button" className="admin-text-button danger" onClick={() => removeEvent(item)} disabled={busyKey !== ""}>Remove</button>
                </div>
              </div>
            )) : <p className="admin-empty">No events yet. Add the next confirmed programme or save it as a draft.</p>}
          </div>
        </AdminCard>
      ) : null}

      {activeSection === "gallery" && can("media") ? (
        <AdminCard
          title={editingGallery ? "Edit gallery photo" : "Gallery"}
          description="Upload a photo to CAI Storage or use a public HTTPS URL. Published photos appear in the public gallery."
          action={editingGallery ? <button type="button" className="admin-secondary" onClick={() => { setGalleryForm(EMPTY_GALLERY); setGalleryFile(null); setGalleryFileError(""); }} disabled={busyKey === "gallery-save"}>Cancel edit</button> : undefined}
        >
          <form onSubmit={saveGallery} className="admin-form" aria-busy={busyKey === "gallery-save"}>
            <div className="admin-fields">
              <div className="admin-field wide">
                <label htmlFor="gallery-file">Upload image (optional)</label>
                <input id="gallery-file" type="file" accept="image/*" onChange={onGalleryFile} disabled={busyKey === "gallery-save"} />
                <p className="admin-file-meta" id="gallery-file-hint">{galleryFile ? `Selected: ${galleryFile.name} · ${formatBytes(galleryFile.size)}` : "Images up to 20 MiB. Uploading replaces the URL below for new items."}</p>
                {galleryFileError ? <p role="alert" className="admin-alert">{galleryFileError}</p> : null}
              </div>
              <div className="admin-field wide"><label htmlFor="gallery-url">Image URL</label><input id="gallery-url" type="url" value={galleryForm.src} onChange={(e) => setGalleryForm({ ...galleryForm, src: e.target.value })} placeholder="https://drive.google.com/thumbnail?id=…&sz=w1600" disabled={busyKey === "gallery-save"} /></div>
              <div className="admin-field wide"><label htmlFor="gallery-caption">Photo caption</label><input id="gallery-caption" required value={galleryForm.caption} onChange={(e) => setGalleryForm({ ...galleryForm, caption: e.target.value })} placeholder="Students explore an AI vision demo" disabled={busyKey === "gallery-save"} /></div>
              <div className="admin-field"><label htmlFor="gallery-tag">Category</label><input id="gallery-tag" value={galleryForm.tag} onChange={(e) => setGalleryForm({ ...galleryForm, tag: e.target.value })} maxLength={40} disabled={busyKey === "gallery-save"} /></div>
              <div className="admin-field"><label className="admin-check" htmlFor="gallery-published"><input id="gallery-published" type="checkbox" checked={galleryForm.published} onChange={(e) => setGalleryForm({ ...galleryForm, published: e.target.checked })} disabled={busyKey === "gallery-save"} />Publish photo</label></div>
            </div>
            <div className="admin-actions">
              <button type="submit" className="admin-primary" disabled={busyKey === "gallery-save"}>{busyKey === "gallery-save" ? "Saving…" : editingGallery ? "Save photo" : galleryForm.published ? "Publish photo" : "Save draft"}</button>
              {editingGallery ? <button type="button" className="admin-secondary" onClick={() => { setGalleryForm(EMPTY_GALLERY); setGalleryFile(null); setGalleryFileError(""); }} disabled={busyKey === "gallery-save"}>Cancel</button> : null}
            </div>
          </form>
          <div className="admin-list" aria-label="Gallery list">
            {gallery.length ? gallery.map((photo) => (
              <div className="admin-row admin-thumbnail-row" key={photo.id || photo.src}>
                {photo.src ? <Image className="admin-row-thumb" src={photo.src} alt="" width={208} height={152} loading="lazy" sizes="104px" unoptimized={!photo.src.startsWith("/") && !photo.src.includes(".supabase.co") && !photo.src.includes("googleusercontent.com") && !photo.src.includes("drive.google.com")} /> : null}
                <div className="admin-row-main"><strong>{photo.caption}</strong><p>{photo.tag}</p></div>
                <div className="admin-row-actions">
                  <PublishedBadge published={photo.published} />
                  <button type="button" className="admin-text-button" onClick={() => editGallery(photo)} disabled={busyKey !== ""}>Edit</button>
                  <button type="button" className="admin-text-button" onClick={() => toggleGalleryPublished(photo)} disabled={busyKey !== ""}>{photo.published ? "Draft" : "Publish"}</button>
                  <button type="button" className="admin-text-button danger" onClick={() => removeGallery(photo)} disabled={busyKey !== ""}>Remove</button>
                </div>
              </div>
            )) : <p className="admin-empty">No gallery photos yet. Upload the first Centre event photo above.</p>}
          </div>
        </AdminCard>
      ) : null}

      {activeSection === "newsletters" && can("media") ? (
        <AdminCard
          title={editingIssue ? "Edit newsletter issue" : "Newsletters"}
          description="Write the next CAI dispatch. Drafts stay private until you publish them."
          action={editingIssue ? <button type="button" className="admin-secondary" onClick={() => setIssueForm(EMPTY_ISSUE)} disabled={busyKey === "issue-save"}>Cancel edit</button> : undefined}
        >
          <form onSubmit={saveIssue} className="admin-form" aria-busy={busyKey === "issue-save"}>
            <div className="admin-fields">
              <div className="admin-field"><label htmlFor="issue-title">Headline</label><input id="issue-title" required value={issueForm.title} onChange={(e) => setIssueForm({ ...issueForm, title: e.target.value })} placeholder="What we built this month" disabled={busyKey === "issue-save"} /></div>
              <div className="admin-field"><label htmlFor="issue-date">Issue date</label><input id="issue-date" type="date" required value={issueForm.date} onChange={(e) => setIssueForm({ ...issueForm, date: e.target.value })} disabled={busyKey === "issue-save"} /></div>
              <div className="admin-field wide"><label htmlFor="issue-excerpt">Short summary</label><textarea id="issue-excerpt" required rows={2} value={issueForm.excerpt} onChange={(e) => setIssueForm({ ...issueForm, excerpt: e.target.value })} maxLength={320} disabled={busyKey === "issue-save"} /></div>
              <div className="admin-field wide"><label htmlFor="issue-body">Body paragraphs</label><textarea id="issue-body" rows={6} value={issueForm.body} onChange={(e) => setIssueForm({ ...issueForm, body: e.target.value })} placeholder="One paragraph per line" disabled={busyKey === "issue-save"} /></div>
              <div className="admin-field wide"><label className="admin-check" htmlFor="issue-published"><input id="issue-published" type="checkbox" checked={issueForm.published} onChange={(e) => setIssueForm({ ...issueForm, published: e.target.checked })} disabled={busyKey === "issue-save"} />Publish issue</label></div>
            </div>
            <div className="admin-actions">
              <button type="submit" className="admin-primary" disabled={busyKey === "issue-save"}>{busyKey === "issue-save" ? "Saving…" : editingIssue ? "Save issue" : issueForm.published ? "Publish issue" : "Save draft"}</button>
              {editingIssue ? <button type="button" className="admin-secondary" onClick={() => setIssueForm(EMPTY_ISSUE)} disabled={busyKey === "issue-save"}>Cancel</button> : null}
            </div>
          </form>
          <div className="admin-list" aria-label="Newsletter list">
            {issues.length ? issues.map((issue) => (
              <div className="admin-row" key={issue.id || issue.slug}>
                <div className="admin-row-main"><strong>{issue.title}</strong><p>{issue.issue} · {issue.date || "No date"} · {issue.excerpt}</p></div>
                <div className="admin-row-actions">
                  <PublishedBadge published={issue.published} />
                  <button type="button" className="admin-text-button" onClick={() => editIssue(issue)} disabled={busyKey !== ""}>Edit</button>
                  <button type="button" className="admin-text-button" onClick={() => toggleIssuePublished(issue)} disabled={busyKey !== ""}>{issue.published ? "Draft" : "Publish"}</button>
                  <button type="button" className="admin-text-button danger" onClick={() => removeIssue(issue)} disabled={busyKey !== ""}>Remove</button>
                </div>
              </div>
            )) : <p className="admin-empty">No newsletter issues yet.</p>}
          </div>
        </AdminCard>
      ) : null}

      {activeSection === "social" && can("media") ? (
        <AdminCard
          title={editingSocial ? "Edit Instagram post" : "Instagram"}
          description="Pin official CAI posts and reels. The public site links to the real post; it does not fabricate a feed."
          action={editingSocial ? <button type="button" className="admin-secondary" onClick={() => setSocialForm(EMPTY_SOCIAL)} disabled={busyKey === "social-save"}>Cancel edit</button> : undefined}
        >
          <form onSubmit={saveSocialPost} className="admin-form" aria-busy={busyKey === "social-save"}>
            <div className="admin-fields">
              <div className="admin-field"><label htmlFor="social-url">Instagram post or reel URL</label><input id="social-url" type="url" required value={socialForm.url} onChange={(e) => setSocialForm({ ...socialForm, url: e.target.value })} placeholder="https://www.instagram.com/p/…/" disabled={busyKey === "social-save"} /></div>
              <div className="admin-field"><label htmlFor="social-date">Post date</label><input id="social-date" type="date" value={socialForm.postedAt} onChange={(e) => setSocialForm({ ...socialForm, postedAt: e.target.value })} disabled={busyKey === "social-save"} /></div>
              <div className="admin-field"><label htmlFor="social-caption">Caption</label><input id="social-caption" value={socialForm.caption} onChange={(e) => setSocialForm({ ...socialForm, caption: e.target.value })} maxLength={160} disabled={busyKey === "social-save"} /></div>
              <div className="admin-field"><label htmlFor="social-image">Preview image URL (optional)</label><input id="social-image" type="url" value={socialForm.imageUrl} onChange={(e) => setSocialForm({ ...socialForm, imageUrl: e.target.value })} placeholder="https://…" disabled={busyKey === "social-save"} /></div>
              <div className="admin-field wide"><label className="admin-check" htmlFor="social-published"><input id="social-published" type="checkbox" checked={socialForm.published} onChange={(e) => setSocialForm({ ...socialForm, published: e.target.checked })} disabled={busyKey === "social-save"} />Publish post</label></div>
            </div>
            <div className="admin-actions">
              <button type="submit" className="admin-primary" disabled={busyKey === "social-save"}>{busyKey === "social-save" ? "Saving…" : editingSocial ? "Save post" : socialForm.published ? "Publish post" : "Save draft"}</button>
              {editingSocial ? <button type="button" className="admin-secondary" onClick={() => setSocialForm(EMPTY_SOCIAL)} disabled={busyKey === "social-save"}>Cancel</button> : null}
            </div>
          </form>
          <div className="admin-list" aria-label="Instagram list">
            {social.length ? social.map((post) => (
              <div className="admin-row" key={post.id || post.url}>
                <div className="admin-row-main"><strong><a href={post.url} target="_blank" rel="noreferrer">{post.caption || post.url}</a></strong><p>{post.postedAt || "No date"}</p></div>
                <div className="admin-row-actions">
                  <PublishedBadge published={post.published} />
                  <button type="button" className="admin-text-button" onClick={() => editSocialPost(post)} disabled={busyKey !== ""}>Edit</button>
                  <button type="button" className="admin-text-button" onClick={() => toggleSocialPublished(post)} disabled={busyKey !== ""}>{post.published ? "Draft" : "Publish"}</button>
                  <button type="button" className="admin-text-button danger" onClick={() => removeSocialPost(post)} disabled={busyKey !== ""}>Remove</button>
                </div>
              </div>
            )) : <p className="admin-empty">No Instagram posts pinned yet.</p>}
          </div>
        </AdminCard>
      ) : null}

      {activeSection === "attendance" && can("documentation") ? (
        <AdminCard title="Attendance" description="Mark participation for a session and export the record when the session ends.">
          <form onSubmit={addAtt} className="admin-form" aria-busy={busyKey === "attendance-save"}>
            <div className="admin-fields">
              <div className="admin-field"><label htmlFor="attn">Student name or register number</label><input id="attn" required value={attName} onChange={(e) => setAttName(e.target.value)} placeholder="Student name / register no." disabled={busyKey === "attendance-save"} /></div>
              <div className="admin-field"><label htmlFor="att-event">Event or session</label><input id="att-event" value={attEvent} onChange={(e) => setAttEvent(e.target.value)} placeholder="General attendance" disabled={busyKey === "attendance-save"} /></div>
            </div>
            <div className="admin-actions">
              <button type="submit" className="admin-primary" disabled={busyKey === "attendance-save"}>{busyKey === "attendance-save" ? "Saving…" : "Mark present"}</button>
              <button type="button" className="admin-secondary" onClick={exportAttendance} disabled={!att.length}>Export attendance CSV</button>
            </div>
          </form>
          <div className="admin-list" aria-label="Attendance list">
            {att.length ? att.map((entry) => (
              <div className="admin-row" key={entry.id || `${entry.name}-${entry.eventTitle}`}>
                <div className="admin-row-main"><strong>{entry.name}</strong><p>{entry.eventTitle}</p></div>
                <button type="button" aria-pressed={entry.present} aria-label={`${entry.present ? "Mark absent" : "Mark present"} for ${entry.name}, ${entry.eventTitle}`} className="admin-text-button" onClick={() => toggleAttendance(entry)} disabled={busyKey !== ""}>
                  {entry.present ? "Present · Undo" : "Absent · Mark present"}
                </button>
              </div>
            )) : <p className="admin-empty">Nobody marked yet.</p>}
          </div>
        </AdminCard>
      ) : null}

      {activeSection === "documents" && can("documentation") ? (
        <AdminCard title="Documents" description={isCloud ? "Private files for Documentation and Root only. Each file can be up to 100 MiB." : "Local preview stores file names only; no file contents are uploaded."}>
          <label htmlFor="fup" className="admin-drop">
            <span>{uploadingDocs ? "Uploading…" : "Choose files (max 100 MiB each)"}</span>
            <input id="fup" type="file" multiple aria-describedby="fup-hint" className="sr-only" onChange={onFiles} disabled={uploadingDocs} />
          </label>
          <p id="fup-hint" className="admin-file-meta">PDFs, spreadsheets, documents, or other Centre records.</p>
          {fileError ? <p role="alert" className="admin-alert">{fileError}</p> : null}
          <div className="admin-list" aria-label="Documents list">
            {docs.length ? docs.map((doc) => (
              <div className="admin-row" key={doc.id || doc.name}>
                <div className="admin-row-main"><strong>{doc.name}</strong><p>{formatBytes(doc.size)} · {doc.type}</p></div>
                <div className="admin-row-actions">
                  {doc.storagePath ? <button type="button" className="admin-text-button" onClick={() => openDocument(doc)} aria-label={`Open ${doc.name}`} disabled={busyKey !== ""}>{busyKey === `doc-open-${doc.id || doc.name}` ? "Opening…" : "Open"}</button> : null}
                  <button type="button" className="admin-text-button danger" onClick={() => removeDoc(doc)} aria-label={`Remove ${doc.name}`} disabled={busyKey !== ""}>Remove</button>
                </div>
              </div>
            )) : <p className="admin-empty">No document records yet.</p>}
          </div>
        </AdminCard>
      ) : null}

      {activeSection === "tables" && can("documentation") ? (
        <AdminCard title="Data tables" description="Build a simple table, save it, and export it for Centre records.">
          <form className="admin-form" onSubmit={(e) => { e.preventDefault(); saveTable(); }} aria-busy={savingTable}>
            <div className="admin-field" style={{ maxWidth: 520 }}>
              <label htmlFor="table-title">Table title</label>
              <input id="table-title" value={tableTitle} onChange={(e) => setTableTitle(e.target.value)} placeholder="CAI data table" disabled={savingTable} />
            </div>
            <div className="admin-table-wrap" tabIndex={0} aria-label="Editable data table">
              <table>
                <tbody>
                  {table.map((row, r) => (
                    <tr key={r}>{row.map((cell, c) => {
                      const CellTag = r === 0 ? "th" : "td";
                      return (
                        <CellTag key={c} {...(r === 0 ? { scope: "col" as const } : {})}>
                          <label className="sr-only" htmlFor={`c-${r}-${c}`}>{r === 0 ? `Column ${c + 1} header` : `Row ${r + 1}, column ${c + 1}${row[0] ? ` (${row[0]})` : ""}`}</label>
                          <input id={`c-${r}-${c}`} value={cell} onChange={(e) => { const next = table.map((x) => [...x]); next[r][c] = e.target.value; setTable(next); }} placeholder={r === 0 ? "Header" : "…"} disabled={savingTable} />
                        </CellTag>
                      );
                    })}</tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="admin-actions">
              <button type="submit" className="admin-primary" disabled={savingTable}>{savingTable ? "Saving…" : "Save table"}</button>
              <button type="button" className="admin-secondary" onClick={exportXlsx} disabled={savingTable}>Export Excel (.xlsx)</button>
              <button type="button" className="admin-secondary" onClick={exportPdf} disabled={savingTable}>Export PDF</button>
              <button type="button" className="admin-secondary" onClick={exportCsv} disabled={savingTable}>Export CSV</button>
              <button type="button" className="admin-secondary" onClick={() => setTable([...table, Array(table[0].length).fill("")])} disabled={savingTable}>Add row</button>
              <button type="button" className="admin-secondary" onClick={addTableColumn} disabled={savingTable}>Add column</button>
            </div>
          </form>
        </AdminCard>
      ) : null}

      {activeSection === "subscribers" && role === "root" ? (
        <AdminCard title="Newsletter subscribers" description="People who joined the CAI dispatch list. This list is visible only to Root.">
          <div className="admin-list">
            {subs.length ? subs.map((subscriber, index) => (
              <div className="admin-row" key={`${subscriber.email}-${index}`}>
                <div className="admin-row-main"><strong>{subscriber.email}</strong><p>{subscriber.at ? new Date(subscriber.at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "Date not recorded"}</p></div>
                <span className="admin-badge">Subscriber</span>
              </div>
            )) : <p className="admin-empty">No subscribers yet{isCloud ? "." : " in this preview."}</p>}
          </div>
        </AdminCard>
      ) : null}
    </AdminPanelShell>
  );
}
