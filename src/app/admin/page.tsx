"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { jsPDF } from "jspdf";
import { autoTable } from "jspdf-autotable";
import { zipSync, strToU8 } from "fflate";
import { supabase, supabaseConfigured } from "@/lib/supabase";

type Role = "root" | "documentation" | "media";
type AdminEvent = { id?: string; title: string; date: string; detail: string };
type GalleryItem = { id?: string; src: string; caption: string; tag: string };
type NewsletterIssue = { id?: string; slug: string; issue: string; title: string; date: string; excerpt: string; body: string[] };
type SocialPost = { id?: string; url: string; caption: string; postedAt: string; imageUrl: string };
const USERS: Record<string, { role: Role; label: string }> = {
  root: { role: "root", label: "Root — full access" },
  documentation: { role: "documentation", label: "Documentation — attendance & documents" },
  media: { role: "media", label: "Media & Graphics — events, gallery, newsletter" },
};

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

export default function AdminPage() {
  const [role, setRole] = useState<Role | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(false);
  const [userId, setUserId] = useState("");
  const [user, setUser] = useState("root");
  const [authEmail, setAuthEmail] = useState("");
  const [pw, setPw] = useState("");
  const [err, setErr] = useState("");
  const [events, setEvents] = useState<AdminEvent[]>([]);
  const [evForm, setEvForm] = useState({ title: "", date: "", detail: "" });
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [galleryForm, setGalleryForm] = useState({ src: "", caption: "", tag: "Event" });
  const [issues, setIssues] = useState<NewsletterIssue[]>([]);
  const [issueForm, setIssueForm] = useState({ title: "", date: "", excerpt: "", body: "" });
  const [social, setSocial] = useState<SocialPost[]>([]);
  const [socialForm, setSocialForm] = useState({ url: "", caption: "", postedAt: "", imageUrl: "" });
  const [att, setAtt] = useState<{ id?: string; name: string; present: boolean; eventTitle: string }[]>([]);
  const [attName, setAttName] = useState("");
  const [attEvent, setAttEvent] = useState("");
  const [docs, setDocs] = useState<{ id?: string; name: string; size: number; type: string; storagePath?: string }[]>([]);
  const [fileError, setFileError] = useState("");
  const [table, setTable] = useState<string[][]>([["Name", "Department", "AI tools used"], ["", "", ""]]);
  const [activeTableId, setActiveTableId] = useState<string | null>(null);
  const [tableTitle, setTableTitle] = useState("CAI data table");
  const [subs, setSubs] = useState<{ email: string; at: string }[]>([]);

  useEffect(() => {
    let active = true;
    const loadLocal = () => {
      setEvents(load<AdminEvent[]>("cai-events", []));
      setGallery(load<GalleryItem[]>("cai-gallery", []));
      setIssues(load<NewsletterIssue[]>("cai-newsletters", []));
      setSocial(load<SocialPost[]>("cai-social", []));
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
          setErr("This account has no CAI admin role. Ask the project owner to check its profile.");
          return;
        }
        setDataLoading(true); setUserId(currentUser.id); setRole(profile.role as Role);
      } catch { if (active) setErr("Could not restore the Supabase session. Sign in again."); }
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
        client.from("events").select("id,title,starts_at,description").order("starts_at", { ascending: true }),
        client.from("gallery_items").select("id,image_url,caption,event_title").order("sort", { ascending: true }),
        client.from("newsletters").select("id,slug,issue_label,title,excerpt,body,published_at").order("published_at", { ascending: false }),
        client.from("social_posts").select("id,url,caption,image_url,posted_at").order("posted_at", { ascending: false }),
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
      if (firstError) setErr(`Supabase data could not be loaded: ${firstError.message}`);
      setEvents((eventRes.data || []).map((e) => ({ id: e.id, title: e.title, date: e.starts_at || "", detail: e.description || "" })));
      setGallery((galleryRes.data || []).map((p) => ({ id: p.id, src: p.image_url, caption: p.caption || "", tag: p.event_title || "Event" })));
      setIssues((issueRes.data || []).map((n, i) => ({ id: n.id, slug: n.slug, issue: n.issue_label || `Issue ${String(i + 1).padStart(2, "0")}`, title: n.title, date: n.published_at?.slice(0, 10) || "", excerpt: n.excerpt || "", body: (n.body || "").split(/\n+/).filter(Boolean) })));
      setSocial((socialRes.data || []).map((p) => ({ id: p.id, url: p.url, caption: p.caption || "", postedAt: p.posted_at || "", imageUrl: p.image_url || "" })));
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
    void loadCloud().catch((error: unknown) => {
      if (active) setErr(`Supabase data could not be loaded: ${error instanceof Error ? error.message : "unknown error"}`);
    }).finally(() => { if (active) setDataLoading(false); });
    return () => { active = false; };
  }, [role]);

  const login = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    try {
      if (supabaseConfigured && supabase) {
        const email = authEmail.trim().toLowerCase();
        if (!email) { setErr("Enter the email address assigned to your CAI admin account."); return; }
        const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password: pw });
        if (authError || !data.user) { setErr("Sign-in failed. Check the account password and Supabase setup."); return; }
        const { data: profile, error: profileError } = await supabase.from("profiles").select("role").eq("user_id", data.user.id).single();
        if (profileError || !profile || !["root", "documentation", "media"].includes(profile.role)) {
          await supabase.auth.signOut(); setErr("This account has no CAI admin role. Ask the project owner to check its profile."); return;
        }
        setDataLoading(true); setUserId(data.user.id); setRole(profile.role as Role); setPw(""); return;
      }
      const response = await fetch("/api/demo-login", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ username: user, password: pw }),
      });
      const result = await response.json();
      if (!response.ok) { setErr(result.error || "Demo sign-in failed."); return; }
      setRole(result.role as Role); setPw("");
    } catch { setErr("Could not sign in. Check the network and Supabase project settings."); }
  };
  const logout = async () => {
    if (supabaseConfigured && supabase) { await supabase.auth.signOut(); }
    setRole(null); setUserId(""); setDataLoading(false);
  };

  const addEvent = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (!evForm.title.trim() || !evForm.date) { setErr("Add an event title and date before publishing."); return; }
    if (supabaseConfigured && supabase) {
      const { data: created, error } = await supabase.from("events").insert({ title: evForm.title.trim(), starts_at: evForm.date || null, description: evForm.detail.trim(), published: true }).select("id,title,starts_at,description").single();
      if (error || !created) { setErr(`Event was not saved: ${error?.message || "Supabase returned no saved row."}`); return; }
      setEvents((current) => [...current, { id: created.id, title: created.title, date: created.starts_at || "", detail: created.description || "" }].sort((a, b) => a.date.localeCompare(b.date)));
    } else {
      const next = [evForm, ...events]; setEvents(next); save("cai-events", next);
    }
    setEvForm({ title: "", date: "", detail: "" });
  };
  const removeEvent = async (index: number) => {
    const item = events[index];
    if (supabaseConfigured && supabase && item.id) {
      const { data: removed, error } = await supabase.from("events").delete().eq("id", item.id).select("id").single();
      if (error || !removed) { setErr(`Event was not removed: ${error?.message || "no matching event was deleted."}`); return; }
    }
    const next = events.filter((_, i) => i !== index); setEvents(next);
    if (!supabaseConfigured) save("cai-events", next);
  };
  const addGallery = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    try {
      const u = new URL(galleryForm.src);
      if (u.protocol !== "https:" || !galleryForm.caption.trim()) throw new Error();
      if (supabaseConfigured && supabase) {
        const { error } = await supabase.from("gallery_items").insert({ image_url: u.toString(), caption: galleryForm.caption.trim(), event_title: galleryForm.tag.trim() || "Event", published: true, sort: gallery.length });
        if (error) { setErr(`Gallery item was not saved: ${error.message}`); return; }
        const { data } = await supabase.from("gallery_items").select("id,image_url,caption,event_title").order("sort", { ascending: true });
        setGallery((data || []).map((p) => ({ id: p.id, src: p.image_url, caption: p.caption || "", tag: p.event_title || "Event" })));
      } else {
        const next = [{ ...galleryForm }, ...gallery]; setGallery(next); save("cai-gallery", next);
      }
      setGalleryForm({ src: "", caption: "", tag: "Event" });
    } catch { setErr("Use a valid HTTPS image URL (a Drive image link must be shared publicly). Add a caption too."); }
  };
  const removeGallery = async (index: number) => {
    const item = gallery[index];
    if (supabaseConfigured && supabase && item.id) {
      const { data: removed, error } = await supabase.from("gallery_items").delete().eq("id", item.id).select("id").single();
      if (error || !removed) { setErr(`Gallery item was not removed: ${error?.message || "no matching item was deleted."}`); return; }
    }
    const next = gallery.filter((_, i) => i !== index); setGallery(next);
    if (!supabaseConfigured) save("cai-gallery", next);
  };
  const addIssue = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (!issueForm.title.trim() || !issueForm.excerpt.trim() || !issueForm.date) { setErr("Add a headline, summary and issue date before publishing."); return; }
    const baseSlug = issueForm.title.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "issue";
    const slug = `${baseSlug}-${Date.now().toString(36)}`;
    const issue = `Issue ${String(issues.length + 3).padStart(2, "0")}`;
    const body = issueForm.body.split(/\n+/).filter(Boolean);
    if (supabaseConfigured && supabase) {
      const { error } = await supabase.from("newsletters").insert({ slug, issue_label: issue, title: issueForm.title.trim(), excerpt: issueForm.excerpt.trim(), body: body.join("\n"), published_at: `${issueForm.date}T12:00:00.000Z`, published: true });
      if (error) { setErr(`Newsletter was not published: ${error.message}`); return; }
      const { data } = await supabase.from("newsletters").select("id,slug,issue_label,title,excerpt,body,published_at").order("published_at", { ascending: false });
      setIssues((data || []).map((n, i) => ({ id: n.id, slug: n.slug, issue: n.issue_label || `Issue ${String(i + 1).padStart(2, "0")}`, title: n.title, date: n.published_at?.slice(0, 10) || "", excerpt: n.excerpt || "", body: (n.body || "").split(/\n+/).filter(Boolean) })));
    } else {
      const next = [{ slug, issue, ...issueForm, body }, ...issues]; setIssues(next); save("cai-newsletters", next);
    }
    setIssueForm({ title: "", date: "", excerpt: "", body: "" });
  };
  const removeIssue = async (index: number) => {
    const item = issues[index];
    if (supabaseConfigured && supabase && item.id) {
      const { data: removed, error } = await supabase.from("newsletters").delete().eq("id", item.id).select("id").single();
      if (error || !removed) { setErr(`Newsletter issue was not removed: ${error?.message || "no matching issue was deleted."}`); return; }
    }
    const next = issues.filter((_, i) => i !== index); setIssues(next);
    if (!supabaseConfigured) save("cai-newsletters", next);
  };
  const addSocialPost = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    try {
      const u = new URL(socialForm.url);
      if (u.protocol !== "https:" || !/(^|\.)instagram\.com$/i.test(u.hostname) || !/^\/(p|reel|tv)\//.test(u.pathname)) throw new Error();
      if (socialForm.imageUrl) { const image = new URL(socialForm.imageUrl); if (image.protocol !== "https:") throw new Error(); }
      if (supabaseConfigured && supabase) {
        const { error } = await supabase.from("social_posts").insert({ platform: "instagram", url: u.toString(), caption: socialForm.caption.trim(), image_url: socialForm.imageUrl || null, posted_at: `${socialForm.postedAt}T12:00:00.000Z`, published: true });
        if (error) { setErr(`Instagram post was not saved: ${error.message}`); return; }
        const { data } = await supabase.from("social_posts").select("id,url,caption,image_url,posted_at").order("posted_at", { ascending: false });
        setSocial((data || []).map((p) => ({ id: p.id, url: p.url, caption: p.caption || "", postedAt: p.posted_at || "", imageUrl: p.image_url || "" })));
      } else {
        const next = [socialForm, ...social]; setSocial(next); save("cai-social", next);
      }
      setSocialForm({ url: "", caption: "", postedAt: "", imageUrl: "" });
    } catch { setErr("Use an HTTPS Instagram post/reel URL and an optional HTTPS preview image URL."); }
  };
  const removeSocialPost = async (index: number) => {
    const item = social[index];
    if (supabaseConfigured && supabase && item.id) {
      const { data: removed, error } = await supabase.from("social_posts").delete().eq("id", item.id).select("id").single();
      if (error || !removed) { setErr(`Instagram post was not removed: ${error?.message || "no matching post was deleted."}`); return; }
    }
    const next = social.filter((_, i) => i !== index); setSocial(next);
    if (!supabaseConfigured) save("cai-social", next);
  };
  const addAtt = async (e: React.FormEvent) => {
    e.preventDefault(); setErr("");
    if (!attName.trim()) return;
    const eventTitle = attEvent.trim() || "General attendance";
    if (supabaseConfigured && supabase) {
      const { data: created, error } = await supabase.from("attendance").insert({ event_title: eventTitle, student: attName.trim(), present: true, marked_by: userId || null }).select("id,event_title,student,present").single();
      if (error || !created) { setErr(`Attendance was not saved: ${error?.message || "Supabase returned no saved row."}`); return; }
      setAtt((current) => [{ id: created.id, name: created.student, present: created.present, eventTitle: created.event_title }, ...current]);
    } else {
      const next = [...att, { name: attName.trim(), present: true, eventTitle }]; setAtt(next); save("cai-attendance", next);
    }
    setAttName("");
  };
  const toggleAttendance = async (index: number) => {
    const item = att[index];
    if (supabaseConfigured && supabase && item.id) {
      const { data: updated, error } = await supabase.from("attendance").update({ present: !item.present }).eq("id", item.id).select("id,present").single();
      if (error || !updated) { setErr(`Attendance was not updated: ${error?.message || "no matching record was updated."}`); return; }
    }
    const next = att.map((entry, i) => i === index ? { ...entry, present: !entry.present } : entry);
    setAtt(next); if (!supabaseConfigured) save("cai-attendance", next);
  };
  const exportAttendance = () => {
    const csv = [["Event", "Name", "Status"], ...att.map((a) => [a.eventTitle, a.name, a.present ? "Present" : "Absent"])].map((r) => r.map(csvCell).join(",")).join("\n");
    download("cai-attendance.csv", new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
  };
  const removeDoc = async (index: number) => {
    const item = docs[index];
    if (supabaseConfigured && supabase && item.id) {
      if (item.storagePath) {
        const { error } = await supabase.storage.from("documents").remove([item.storagePath]);
        if (error) { setErr(`File was not removed: ${error.message}`); return; }
      }
      const { data: removed, error } = await supabase.from("documents").delete().eq("id", item.id).select("id").single();
      if (error || !removed) { setErr(`File record was not removed: ${error?.message || "no matching file record was deleted."}`); return; }
    }
    const next = docs.filter((_, i) => i !== index); setDocs(next);
    if (!supabaseConfigured) save("cai-docs", next);
  };
  const openDocument = async (item: typeof docs[number]) => {
    if (!supabase || !item.storagePath) return;
    const { data, error } = await supabase.storage.from("documents").createSignedUrl(item.storagePath, 60);
    if (error || !data?.signedUrl) { setErr(`Secure download link could not be created: ${error?.message || "unknown error"}`); return; }
    window.location.assign(data.signedUrl);
  };
  const onFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
        if (error || !data) { errors.push(`${file.name}: ${error?.message || "upload failed"}`); continue; }
        const { data: record, error: recordError } = await supabase.from("documents").insert({ name: file.name, storage_path: data.path, size_bytes: file.size, mime: file.type || "file", uploaded_by: userId }).select("id,name,storage_path,size_bytes,mime").single();
        if (recordError || !record) {
          await supabase.storage.from("documents").remove([data.path]);
          errors.push(`${file.name}: metadata was not saved (${recordError?.message || "unknown error"})`); continue;
        }
        added.push({ id: record.id, name: record.name, size: Number(record.size_bytes), type: record.mime || "file", storagePath: record.storage_path });
      }
      if (added.length) setDocs([...added, ...docs]);
    } else if (accepted.length) {
      const next = [...docs, ...accepted.map((f) => ({ name: f.name, size: f.size, type: f.type || "file" }))];
      setDocs(next); save("cai-docs", next);
    }
    setFileError(errors.join(" "));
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
    setErr("");
    const title = tableTitle.trim() || "CAI data table";
    if (supabaseConfigured && supabase) {
      if (activeTableId) {
        const { data: updated, error } = await supabase.from("doc_tables").update({ title, data: table, updated_at: new Date().toISOString() }).eq("id", activeTableId).select("id").single();
        if (error || !updated) { setErr(`Table was not saved: ${error?.message || "no matching table was updated."}`); return; }
      } else {
        const { data, error } = await supabase.from("doc_tables").insert({ title, data: table, created_by: userId || null }).select("id,title,data,updated_at").single();
        if (error || !data) { setErr(`Table was not saved: ${error?.message || "unknown error"}`); return; }
        setActiveTableId(data.id); setTableTitle(data.title);
      }
      save("cai-table", table);
    } else {
      save("cai-table", table);
    }
  };
  const addTableColumn = () => setTable(table.map((row) => [...row, ""]));
  const inputCls = "w-full rounded-xl bg-white/5 border border-white/15 px-4 py-3 placeholder:text-white/45";
  const btnCls = "rounded-full bg-[#b69143] px-5 py-2.5 font-semibold text-[#00001c] hover:bg-white transition-colors";

  if (authLoading) return <main className="min-h-screen grid place-items-center bg-[#00001c] px-4 text-white"><p role="status">Checking CAI admin session…</p></main>;

  if (!role) return (
    <main className="min-h-screen grid place-items-center bg-[#00001c] px-4 py-16">
      <div className="w-full max-w-md rounded-3xl border border-white/12 bg-[#121826] p-8">
        <Link href="/" className="text-sm text-[#d9b45b] underline underline-offset-4">← Back to site</Link>
        <h1 className="font-display mt-4 text-3xl font-bold">CAI Admin</h1>
        <p className="mt-2 text-sm text-amber-200 bg-amber-400/10 border border-amber-300/30 rounded-xl px-3 py-2">
          {supabaseConfigured
            ? "Supabase Auth is enabled. Sign in with the account password assigned by the CAI project owner."
            : process.env.NODE_ENV === "production"
              ? "Admin sign-in is not connected yet. Demo access is disabled in production — connect Supabase Auth to enable admin login."
              : "DEMO MODE (development only): local-only data, no Supabase backend."}
        </p>
        {(supabaseConfigured || process.env.NODE_ENV === "development") ? (
        <>
        <form onSubmit={login} className="mt-6 space-y-4">
          {supabaseConfigured ? (
            <div>
              <label htmlFor="auth-email" className="mb-1 block text-sm font-semibold">Account email</label>
              <input id="auth-email" type="email" required value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} className={inputCls} autoComplete="username" />
            </div>
          ) : (
            <div>
              <label htmlFor="u" className="mb-1 block text-sm font-semibold">Demo role</label>
              <select id="u" value={user} onChange={(e) => { setUser(e.target.value); setPw(""); }} className={inputCls + " [&>option]:text-black"}>
                <option value="root">root</option>
                <option value="documentation">documentation</option>
                <option value="media">media</option>
              </select>
            </div>
          )}
          <div>
            <label htmlFor="p" className="block text-sm font-semibold mb-1">Password</label>
            <input id="p" type="password" required value={pw} onChange={(e) => setPw(e.target.value)} className={inputCls} autoComplete="current-password" />
          </div>
          {err && <p role="alert" className="text-sm text-red-300">{err}</p>}
          <button type="submit" className={btnCls + " w-full"}>{supabaseConfigured ? "Sign in" : `Sign in as ${USERS[user]?.label.split(" —")[0]}`}</button>
        </form>
        <p className="mt-4 text-xs text-white/60">{supabaseConfigured ? "Use the email assigned to your CAI role. Access is checked against the Supabase profile." : "Development-only placeholders: root / documentation / media; passwords come from .env.development.local."}</p>
        </>
        ) : null}
      </div>
    </main>
  );

  const can = (r: Role) => role === "root" || role === r;

  return (
    <main className="min-h-screen bg-[#00001c] px-4 py-10">
      <div className="mx-auto w-full max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link href="/" className="text-sm text-[#d9b45b] underline underline-offset-4">← Back to site</Link>
            <h1 className="font-display mt-2 text-3xl font-bold capitalize">{role} panel</h1>
            <p className="text-sm text-white/55">{supabaseConfigured ? "Connected to Supabase. Changes save to the shared project database." : "Demo mode — connect Supabase (docs/SUPABASE.md) to make this persistent and secure."}</p>
          </div>
          <button type="button" onClick={logout} className="rounded-full border border-white/25 px-5 py-2.5 font-semibold hover:border-[#d9b45b]">Log out</button>
        </div>
        {err && <p role="alert" className="mt-4 rounded-lg border border-red-300/40 bg-red-950/30 px-4 py-3 text-sm text-red-200">{err}</p>}
        {dataLoading && <p role="status" aria-live="polite" className="mt-4 text-sm text-white/70">Loading shared CAI data…</p>}

        {can("media") && (
          <section className="mt-8 rounded-3xl border border-white/12 bg-[#121826] p-6" aria-labelledby="ev-h">
            <h2 id="ev-h" className="font-display text-2xl font-bold">Upcoming events <span className="text-sm font-normal text-white/50">(Media &amp; Graphics, Root)</span></h2>
            <form onSubmit={addEvent} className="mt-4 grid gap-3 md:grid-cols-3">
              <div><label htmlFor="evt" className="block text-sm font-semibold mb-1">Title</label><input id="evt" required value={evForm.title} onChange={(e) => setEvForm({ ...evForm, title: e.target.value })} className={inputCls} placeholder="AI bootcamp" /></div>
              <div><label htmlFor="evd" className="block text-sm font-semibold mb-1">Date</label><input id="evd" type="date" required value={evForm.date} onChange={(e) => setEvForm({ ...evForm, date: e.target.value })} className={inputCls} /></div>
              <div><label htmlFor="evx" className="block text-sm font-semibold mb-1">Details</label><input id="evx" value={evForm.detail} onChange={(e) => setEvForm({ ...evForm, detail: e.target.value })} className={inputCls} placeholder="Venue, who can join…" /></div>
              <div className="md:col-span-3"><button type="submit" className={btnCls}>Publish event to homepage</button></div>
            </form>
            <ul className="mt-5 space-y-2 text-white/80">
              {events.length ? events.map((ev, i) => <li key={`${ev.title}-${i}`} className="flex items-start justify-between gap-4 rounded-xl bg-white/5 px-4 py-3"><span><strong>{ev.title}</strong> · {ev.date} — {ev.detail}</span><button type="button" onClick={() => removeEvent(i)} className="shrink-0 text-sm underline underline-offset-4 hover:text-[#d9b45b]">Remove</button></li>) : <li className="text-white/45">No admin-added events yet.</li>}
            </ul>

            <div className="mt-8 grid gap-8 border-t border-white/10 pt-8 lg:grid-cols-2">
              <section aria-labelledby="gallery-h">
                <h3 id="gallery-h" className="text-lg font-bold">Gallery</h3>
                <p className="mt-1 text-sm text-white/55">Add a public HTTPS image URL. Drive images must be shared so visitors can view them.</p>
                <form onSubmit={addGallery} className="mt-4 space-y-3">
                  <div><label htmlFor="gallery-url" className="mb-1 block text-sm font-semibold">Image URL</label><input id="gallery-url" type="url" required value={galleryForm.src} onChange={(e) => setGalleryForm({ ...galleryForm, src: e.target.value })} className={inputCls} placeholder="https://drive.google.com/thumbnail?id=…&sz=w1600" /></div>
                  <div><label htmlFor="gallery-caption" className="mb-1 block text-sm font-semibold">Photo caption</label><input id="gallery-caption" required value={galleryForm.caption} onChange={(e) => setGalleryForm({ ...galleryForm, caption: e.target.value })} className={inputCls} placeholder="Students explore an AI vision demo" /></div>
                  <div className="flex flex-wrap items-end gap-3"><div className="min-w-40 flex-1"><label htmlFor="gallery-tag" className="mb-1 block text-sm font-semibold">Category</label><input id="gallery-tag" value={galleryForm.tag} onChange={(e) => setGalleryForm({ ...galleryForm, tag: e.target.value })} className={inputCls} maxLength={40} /></div><button type="submit" className={btnCls}>Add to gallery</button></div>
                </form>
                <ul className="mt-4 space-y-2 text-sm">
                  {gallery.length ? gallery.map((photo, i) => <li key={`${photo.src}-${i}`} className="flex items-center justify-between gap-3 rounded-lg bg-white/5 px-3 py-2"><span className="min-w-0 truncate">{photo.caption} <span className="text-white/45">· {photo.tag}</span></span><button type="button" onClick={() => removeGallery(i)} className="shrink-0 underline underline-offset-4">Remove</button></li>) : <li className="text-white/45">No additional gallery photos yet.</li>}
                </ul>
              </section>

              <section aria-labelledby="newsletter-h">
                <h3 id="newsletter-h" className="text-lg font-bold">Newsletter</h3>
                <p className="mt-1 text-sm text-white/55">Publish an issue directly to the public dispatch list.</p>
                <form onSubmit={addIssue} className="mt-4 space-y-3">
                  <div><label htmlFor="issue-title" className="mb-1 block text-sm font-semibold">Headline</label><input id="issue-title" required value={issueForm.title} onChange={(e) => setIssueForm({ ...issueForm, title: e.target.value })} className={inputCls} placeholder="What we built this month" /></div>
                  <div><label htmlFor="issue-date" className="mb-1 block text-sm font-semibold">Issue date</label><input id="issue-date" type="date" required value={issueForm.date} onChange={(e) => setIssueForm({ ...issueForm, date: e.target.value })} className={inputCls} /></div>
                  <div><label htmlFor="issue-excerpt" className="mb-1 block text-sm font-semibold">Short summary</label><textarea id="issue-excerpt" required rows={2} value={issueForm.excerpt} onChange={(e) => setIssueForm({ ...issueForm, excerpt: e.target.value })} className={inputCls} maxLength={320} /></div>
                  <div><label htmlFor="issue-body" className="mb-1 block text-sm font-semibold">Body paragraphs</label><textarea id="issue-body" rows={4} value={issueForm.body} onChange={(e) => setIssueForm({ ...issueForm, body: e.target.value })} className={inputCls} placeholder="One paragraph per line" /></div>
                  <button type="submit" className={btnCls}>Publish issue</button>
                </form>
                <ul className="mt-4 space-y-2 text-sm">
                  {issues.length ? issues.map((issue, i) => <li key={`${issue.slug}-${i}`} className="flex items-center justify-between gap-3 rounded-lg bg-white/5 px-3 py-2"><span className="min-w-0 truncate">{issue.title} <span className="text-white/45">· {issue.date}</span></span><button type="button" onClick={() => removeIssue(i)} className="shrink-0 underline underline-offset-4">Remove</button></li>) : <li className="text-white/45">No new issues yet.</li>}
                </ul>
              </section>

              <section className="lg:col-span-2" aria-labelledby="social-admin-h">
                <h3 id="social-admin-h" className="text-lg font-bold">Instagram posts</h3>
                <p className="mt-1 text-sm text-white/55">Pin official post or reel links. The site never pretends to have a live feed; real API sync can be enabled when Meta access is available.</p>
                <form onSubmit={addSocialPost} className="mt-4 grid gap-3 md:grid-cols-2">
                  <div><label htmlFor="social-url" className="mb-1 block text-sm font-semibold">Instagram post / reel URL</label><input id="social-url" type="url" required value={socialForm.url} onChange={(e) => setSocialForm({ ...socialForm, url: e.target.value })} className={inputCls} placeholder="https://www.instagram.com/p/…/" /></div>
                  <div><label htmlFor="social-date" className="mb-1 block text-sm font-semibold">Post date</label><input id="social-date" type="date" required value={socialForm.postedAt} onChange={(e) => setSocialForm({ ...socialForm, postedAt: e.target.value })} className={inputCls} /></div>
                  <div><label htmlFor="social-caption" className="mb-1 block text-sm font-semibold">Caption</label><input id="social-caption" value={socialForm.caption} onChange={(e) => setSocialForm({ ...socialForm, caption: e.target.value })} className={inputCls} maxLength={160} /></div>
                  <div><label htmlFor="social-image" className="mb-1 block text-sm font-semibold">Preview image URL (optional)</label><input id="social-image" type="url" value={socialForm.imageUrl} onChange={(e) => setSocialForm({ ...socialForm, imageUrl: e.target.value })} className={inputCls} placeholder="https://…" /></div>
                  <div className="md:col-span-2"><button type="submit" className={btnCls}>Pin Instagram post</button></div>
                </form>
                <ul className="mt-4 space-y-2 text-sm">
                  {social.length ? social.map((post, i) => <li key={`${post.url}-${i}`} className="flex items-center justify-between gap-3 rounded-lg bg-white/5 px-3 py-2"><a href={post.url} target="_blank" rel="noreferrer" className="min-w-0 truncate underline underline-offset-4">{post.caption || post.url} · {post.postedAt}</a><button type="button" onClick={() => removeSocialPost(i)} className="shrink-0 underline underline-offset-4">Remove</button></li>) : <li className="text-white/45">No posts pinned yet.</li>}
                </ul>
              </section>
            </div>
            <p className="mt-6 text-xs text-white/45">{supabaseConfigured ? "Changes are saved to Supabase and appear on the public site after refresh." : "Demo mode stores these changes in this browser only. Connect Supabase before using this with multiple staff accounts or publishing publicly."}</p>
          </section>
        )}

        {can("documentation") && (
          <section className="mt-8 rounded-3xl border border-white/12 bg-[#121826] p-6" aria-labelledby="doc-h">
            <h2 id="doc-h" className="font-display text-2xl font-bold">Documentation <span className="text-sm font-normal text-white/50">(Documentation, Root)</span></h2>
            <div className="mt-6 grid gap-8 lg:grid-cols-2">
              <div>
                <h3 className="font-bold">Attendance</h3>
                <form onSubmit={addAtt} className="mt-3 space-y-3">
                  <div>
                    <label htmlFor="attn" className="mb-1 block text-sm font-semibold">Student name</label>
                    <input id="attn" required value={attName} onChange={(e) => setAttName(e.target.value)} className={inputCls} placeholder="Student name / register no." />
                  </div>
                  <div>
                    <label htmlFor="att-event" className="mb-1 block text-sm font-semibold">Event or session</label>
                    <input id="att-event" value={attEvent} onChange={(e) => setAttEvent(e.target.value)} className={inputCls} placeholder="General attendance" />
                  </div>
                  <button type="submit" className={btnCls}>Mark present</button>
                </form>
                <button type="button" onClick={exportAttendance} disabled={!att.length} className="mt-3 rounded-full border border-white/25 px-4 py-2 text-sm font-semibold hover:border-[#d9b45b] disabled:cursor-not-allowed disabled:opacity-45">Export attendance CSV</button>
                <ul className="mt-4 space-y-2">
                  {att.length ? att.map((a, i) => (
                    <li key={a.id ?? `${a.name}-${i}`} className="flex items-center justify-between gap-3 rounded-xl bg-white/5 px-4 py-2.5">
                      <span>
                        <span className="block font-semibold">{a.name}</span>
                        <span className="block text-xs text-white/50">{a.eventTitle}</span>
                      </span>
                      <button type="button" aria-pressed={a.present} aria-label={`${a.present ? "Mark absent" : "Mark present"} for ${a.name}, ${a.eventTitle}`} className="shrink-0 rounded-full border border-white/20 px-3 py-2 text-sm font-semibold hover:border-[#d9b45b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d9b45b]"
                        onClick={() => toggleAttendance(i)}>
                        {a.present ? "Present · Undo" : "Absent · Mark present"}
                      </button>
                    </li>)) : <li className="text-white/45">Nobody marked yet.</li>}
                </ul>
              </div>
              <div>
                <h3 className="font-bold">Document uploads <span className="font-normal text-white/50 text-sm">(100 MiB per file; {supabaseConfigured ? "private Supabase Storage" : "demo stores names only"})</span></h3>
                <p id="fup-hint" className="mt-2 text-sm text-white/65">PDFs, spreadsheets, documents or other files. {supabaseConfigured ? "Files are private and available only to Documentation and Root users." : "No file contents are uploaded in demo mode."}</p>
                <label htmlFor="fup" className="mt-3 block min-h-16 cursor-pointer rounded-xl border border-dashed border-white/25 px-4 py-6 text-center text-white/75 hover:border-[#d9b45b] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#d9b45b]">
                  Choose files (max 100 MiB each)
                  <input id="fup" type="file" multiple aria-describedby="fup-hint" className="sr-only" onChange={onFiles} />
                </label>
                {fileError && <p role="alert" className="mt-2 text-sm text-red-300">{fileError}</p>}
                <ul className="mt-3 space-y-1.5 text-sm text-white/75">
                  {docs.length ? docs.map((d, i) => (
                    <li key={d.id ?? `${d.name}-${i}`} className="flex items-center justify-between gap-3">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="min-w-0 truncate">{d.name} <span className="text-white/60">({(d.size / 1024).toFixed(1)} KB · {d.type})</span></span>
                        {d.storagePath && (
                          <button type="button" onClick={() => openDocument(d)} aria-label={`Open ${d.name}`} className="shrink-0 underline underline-offset-4 hover:text-[#d9b45b]">Open</button>
                        )}
                      </span>
                      <button type="button" onClick={() => removeDoc(i)} aria-label={`Remove ${d.name}`} className="shrink-0 underline underline-offset-4">Remove</button>
                    </li>)) : <li className="text-white/55">No document records yet.</li>}
                </ul>
              </div>
            </div>
            <div className="mt-8">
              <h3 className="font-bold">Custom data table → export</h3>
              <p className="text-sm text-white/65">Edit rows and columns in the grid. {supabaseConfigured ? "Save sends the table to the shared Supabase doc_tables table." : "Save stores the table in this browser."} Download it as Excel (.xlsx), PDF or CSV. This demo does not run arbitrary SQL.</p>
              <div className="mt-4 max-w-md">
                <label htmlFor="table-title" className="mb-1 block text-sm font-semibold">Table title</label>
                <input id="table-title" value={tableTitle} onChange={(e) => setTableTitle(e.target.value)} className={inputCls} placeholder="CAI data table" />
              </div>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full border-collapse text-sm">
                  <tbody>
                    {table.map((row, r) => (
                      <tr key={r}>{row.map((cell, c) => {
                        const CellTag = r === 0 ? "th" : "td";
                        return (
                        <CellTag key={c} {...(r === 0 ? { scope: "col" as const } : {})} className="border border-white/12 p-1 font-normal">
                          <label className="sr-only" htmlFor={`c-${r}-${c}`}>{r === 0 ? `Column ${c + 1} header` : `Row ${r + 1}, column ${c + 1}${row[0] ? ` (${row[0]})` : ""}`}</label>
                          <input id={`c-${r}-${c}`} value={cell} className="w-full bg-transparent px-2 py-1.5" placeholder={r === 0 ? "Header" : "…"}
                            onChange={(e) => { const next = table.map((x) => [...x]); next[r][c] = e.target.value; setTable(next); }} />
                        </CellTag>); })}
                      </tr>))}
                  </tbody>
                </table>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="rounded-full border border-white/25 px-5 py-2.5 font-semibold hover:border-[#d9b45b]" onClick={saveTable}>Save table</button>
                <button type="button" className={btnCls} onClick={exportXlsx}>Export Excel (.xlsx)</button>
                <button type="button" className="rounded-full border border-white/25 px-5 py-2.5 font-semibold hover:border-[#d9b45b]" onClick={exportPdf}>Export PDF</button>
                <button type="button" className="rounded-full border border-white/25 px-5 py-2.5 font-semibold hover:border-[#d9b45b]" onClick={exportCsv}>Export CSV</button>
                <button type="button" className="rounded-full border border-white/25 px-5 py-2.5 font-semibold hover:border-[#d9b45b]" onClick={() => setTable([...table, Array(table[0].length).fill("")])}>+ Add row</button>
                <button type="button" className="rounded-full border border-white/25 px-5 py-2.5 font-semibold hover:border-[#d9b45b]" onClick={addTableColumn}>+ Add column</button>
              </div>
            </div>
          </section>
        )}

        {role === "root" && (
          <section className="mt-8 rounded-3xl border border-[#d9b45b]/40 bg-[#121826] p-6" aria-labelledby="root-h">
            <h2 id="root-h" className="font-display text-2xl font-bold">Root <span className="text-sm font-normal text-white/50">(everything)</span></h2>
            <div className="mt-4 grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl bg-white/5 p-4"><p className="font-display text-3xl font-bold">{subs.length}</p><p className="text-white/60 text-sm">Newsletter subscribers{supabaseConfigured ? " (shared project list)" : " (this browser)"}</p>
                {subs.map((s, i) => <p key={i} className="mt-1 text-xs text-white/50">{s.email}</p>)}</div>
              <div className="rounded-2xl bg-white/5 p-4"><p className="font-display text-3xl font-bold">{events.length + att.length + docs.length}</p><p className="text-white/60 text-sm">{supabaseConfigured ? "Loaded events, attendance and document records" : "Demo records created in this browser"}</p></div>
              <div className="rounded-2xl bg-white/5 p-4"><p className="font-bold">Accounts</p>
                <ul className="mt-1 text-sm text-white/70"><li>root — full access</li><li>documentation — own page</li><li>media — events/gallery</li></ul>
                <p className="mt-2 text-xs text-amber-200">Use strong, unique passwords for all three accounts before launch.</p></div>
            </div>
          </section>
        )}

        {["root", "documentation", "media"].filter((r) => !can(r as Role)).length > 0 && (
          <p className="mt-6 text-sm text-white/45">Locked for your role: {["root", "documentation", "media"].filter((r) => !can(r as Role)).join(", ")}. Root sees everything.</p>
        )}
      </div>
    </main>
  );
}
