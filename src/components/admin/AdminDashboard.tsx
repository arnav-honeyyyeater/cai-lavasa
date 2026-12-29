"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  SquaresFour,
  ClipboardText,
  UserPlus,
  Flask,
  CalendarBlank,
  Newspaper,
  EnvelopeSimple,
  BookOpenText,
  UsersThree,
  Images,
  ShieldCheck,
  SignOut,
  ArrowSquareOut,
  List,
  X,
  WarningCircle,
  CheckCircle,
} from "@phosphor-icons/react";
import type { SessionUser } from "@/lib/auth";
import { formatShortDate } from "@/lib/date-utils";
import {
  adminFetch,
  type AdminSummaryData,
  type AdminTabId,
} from "./admin-client";
import { AdminOverview } from "./AdminOverview";
import { AttendancePanel } from "./AttendancePanel";
import { RegistrationsPanel } from "./RegistrationsPanel";
import { ProjectsPanel } from "./ProjectsPanel";
import { EventsPanel } from "./EventsPanel";
import { NewsPanel } from "./NewsPanel";
import { NewsletterPanel } from "./NewsletterPanel";
import { PlaybooksPanel } from "./PlaybooksPanel";
import { TeamPanel } from "./TeamPanel";
import { PhotosPanel } from "./PhotosPanel";
import { SecurityPanel } from "./SecurityPanel";

interface NavItem {
  id: AdminTabId;
  label: string;
  description: string;
  group: "Overview" | "Operations" | "Editorial" | "Directory & Media" | "System";
  icon: React.ReactNode;
}

export function AdminDashboard({
  user,
  initialTab,
}: {
  user: SessionUser;
  initialTab?: string;
}) {
  const router = useRouter();

  const navItems = useMemo<NavItem[]>(() => {
    const items: NavItem[] = [
      {
        id: "overview",
        label: "Overview",
        description: "Live operational snapshot, intake status, and quick actions.",
        group: "Overview",
        icon: <SquaresFour size={16} weight="bold" />,
      },
    ];
    if (user.role === "root" || user.role === "documentation") {
      items.push(
        {
          id: "attendance",
          label: "Attendance",
          description: "Daily IST calendar attendance with optional tasks and remarks.",
          group: "Operations",
          icon: <ClipboardText size={16} weight="bold" />,
        },
        {
          id: "registrations",
          label: "Registrations",
          description: "Publish intake, schedule physical interviews, and manage applicants.",
          group: "Operations",
          icon: <UserPlus size={16} weight="bold" />,
        },
        {
          id: "projects",
          label: "Projects",
          description: "Manage student builds, problem statements, and research prototypes.",
          group: "Operations",
          icon: <Flask size={16} weight="bold" />,
        },
        {
          id: "events",
          label: "Events & RSVPs",
          description: "Schedule workshops, track student RSVPs, and publish recaps.",
          group: "Operations",
          icon: <CalendarBlank size={16} weight="bold" />,
        }
      );
    }
    if (user.role === "root" || user.role === "newsletter") {
      items.push(
        {
          id: "news",
          label: "News Feed",
          description: "Manage campus dispatches and @cai.christlavasa Instagram sync.",
          group: "Editorial",
          icon: <Newspaper size={16} weight="bold" />,
        },
        {
          id: "newsletter",
          label: "Newsletter",
          description: "Publish editions, broadcast emails, and manage subscribers.",
          group: "Editorial",
          icon: <EnvelopeSimple size={16} weight="bold" />,
        }
      );
    }
    if (
      user.role === "root" ||
      user.role === "documentation" ||
      user.role === "newsletter"
    ) {
      items.push({
        id: "playbooks",
        label: "AI Playbooks",
        description: "Curate departmental AI tool workflows, starter prompts, and checklists.",
        group: "Editorial",
        icon: <BookOpenText size={16} weight="bold" />,
      });
    }
    if (user.role === "root") {
      items.push(
        {
          id: "team",
          label: "Team & Faculty",
          description: "Assign committees, edit profiles, and upload portraits.",
          group: "Directory & Media",
          icon: <UsersThree size={16} weight="bold" />,
        },
        {
          id: "photos",
          label: "Event Photos",
          description: "Upload field photography and edit captions or tags.",
          group: "Directory & Media",
          icon: <Images size={16} weight="bold" />,
        }
      );
    }
    items.push({
      id: "security",
      label: user.role === "root" ? "Audit & Security" : "Account Security",
      description:
        user.role === "root"
          ? "Rotate password and inspect immutable security audit logs."
          : "Rotate your account password and manage active sessions.",
      group: "System",
      icon: <ShieldCheck size={16} weight="bold" />,
    });
    return items;
  }, [user.role]);

  const validTabIds = useMemo(() => new Set(navItems.map((i) => i.id)), [navItems]);
  const resolvedInitial: AdminTabId = user.mustChangePassword
    ? "security"
    : initialTab && validTabIds.has(initialTab as AdminTabId)
      ? (initialTab as AdminTabId)
      : "overview";

  const [activeTab, setActiveTab] = useState<AdminTabId>(resolvedInitial);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [summary, setSummary] = useState<AdminSummaryData | null>(null);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const timerRef = useRef<number | null>(null);

  const flash = useCallback((type: "ok" | "err", text: string) => {
    setNotice({ type, text });
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setNotice(null);
      timerRef.current = null;
    }, 5000);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const refreshSummary = useCallback(async () => {
    try {
      const res = await adminFetch("/api/admin/summary");
      if (!res.ok) return;
      const data = (await res.json()) as AdminSummaryData;
      setSummary(data);
    } catch {
      // Keep previous summary on transient network error
    }
  }, []);

  useEffect(() => {
    let active = true;
    adminFetch("/api/admin/summary")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data) setSummary(data as AdminSummaryData);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const navigateTab = useCallback(
    (tab: AdminTabId) => {
      if (!validTabIds.has(tab)) return;
      if (user.mustChangePassword && tab !== "security") {
        flash("err", "Rotate your initial password before opening other admin sections.");
        return;
      }
      setActiveTab(tab);
      setDrawerOpen(false);
      if (typeof window !== "undefined") {
        const url = new URL(window.location.href);
        url.searchParams.set("tab", tab);
        window.history.replaceState({}, "", url.toString());
        window.scrollTo({ top: 0, behavior: "auto" });
      }
      void refreshSummary();
    },
    [validTabIds, refreshSummary, user.mustChangePassword, flash]
  );

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  const groups = useMemo(() => {
    const order: NavItem["group"][] = [
      "Overview",
      "Operations",
      "Editorial",
      "Directory & Media",
      "System",
    ];
    return order
      .map((g) => ({ name: g, items: navItems.filter((i) => i.group === g) }))
      .filter((g) => g.items.length > 0);
  }, [navItems]);

  const activeMeta = navItems.find((i) => i.id === activeTab) ?? navItems[0];
  const pendingCount = summary?.ops?.pendingRegistrations ?? 0;
  const intakeOpen = summary?.ops?.registrationSettings?.isOpen;

  const sidebarContent = (
    <div className="flex h-full flex-col bg-night-900 text-ink-light">
      <div className="flex items-center justify-between border-b border-ink-light/12 px-5 py-4">
        <div className="flex min-w-0 items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/cai-emblem.svg"
            alt="CAI emblem"
            className="h-8 w-8 shrink-0 object-contain"
          />
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-bold tracking-[0.06em] uppercase">
              CAI Console
            </p>
            <p className="truncate font-mono text-[10px] tracking-[0.14em] text-gold-400 uppercase">
              {user.role}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close navigation drawer"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-ink-light/20 text-ink-light/80 lg:hidden"
        >
          <X size={16} weight="bold" />
        </button>
      </div>

      <nav
        aria-label="Admin sections"
        className="flex-1 space-y-6 overflow-y-auto px-3 py-5"
      >
        {groups.map((group) => (
          <div key={group.name}>
            {group.name !== "Overview" && (
              <p className="mb-2 px-3 font-mono text-[10px] font-semibold tracking-[0.16em] text-ink-light-muted/80 uppercase">
                {group.name}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => navigateTab(item.id)}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2.5 text-left text-xs font-semibold tracking-[0.04em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-500 ${
                        isActive
                          ? "border-l-2 border-gold-500 bg-night-800 text-gold-400"
                          : "border-l-2 border-transparent text-ink-light/80 hover:bg-night-800/60 hover:text-ink-light"
                      }`}
                    >
                      <span className="inline-flex min-w-0 items-center gap-2.5">
                        <span className="shrink-0">{item.icon}</span>
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.id === "registrations" && (
                        <span className="inline-flex shrink-0 items-center gap-1.5">
                          {intakeOpen !== undefined && (
                            <span
                              title={intakeOpen ? "Registrations Open" : "Registrations Closed"}
                              className={`h-2 w-2 rounded-full ${
                                intakeOpen ? "bg-ok-light" : "bg-err-light"
                              }`}
                            />
                          )}
                          {pendingCount > 0 && (
                            <span className="rounded-[2px] bg-gold-500 px-1.5 py-0.5 font-mono text-[10px] font-bold text-night-950">
                              {pendingCount}
                            </span>
                          )}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="space-y-3 border-t border-ink-light/12 p-4">
        <div className="px-1">
          <p className="truncate text-xs font-semibold text-ink-light">{user.displayName}</p>
          <p className="truncate font-mono text-[10px] text-ink-light-muted">{user.email}</p>
        </div>
        <div className="flex flex-col gap-2">
          <Link
            href="/"
            className="inline-flex h-9 items-center justify-center gap-1.5 border border-ink-light/20 font-mono text-[11px] tracking-[0.12em] text-ink-light/85 uppercase transition-colors hover:border-gold-500 hover:text-gold-400"
          >
            Public Site
            <ArrowSquareOut size={13} />
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 border border-err-light/40 font-mono text-[11px] tracking-[0.12em] text-err-light uppercase transition-colors hover:bg-err-light/10"
          >
            <SignOut size={13} weight="bold" />
            Sign Out
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-[100dvh] bg-night-950 text-ink-light lg:flex">
      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64 lg:border-r lg:border-ink-light/12">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation menu"
          className="fixed inset-0 z-50 flex lg:hidden"
        >
          <div className="w-72 max-w-[85vw] border-r border-ink-light/15 bg-night-900 shadow-2xl">
            {sidebarContent}
          </div>
          <button
            type="button"
            aria-label="Dismiss navigation drawer"
            onClick={() => setDrawerOpen(false)}
            className="flex-1 bg-night-950/75"
          />
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-ink-light/12 bg-night-950/95 backdrop-blur-md">
          <div className="flex min-h-16 items-center justify-between gap-3 px-4 py-3 sm:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center border border-ink-light/20 text-ink-light hover:border-gold-500 lg:hidden"
              >
                <List size={18} weight="bold" />
              </button>
              <div className="min-w-0">
                <h1 className="truncate font-display text-lg font-bold tracking-tight text-ink-light sm:text-xl">
                  {activeMeta.label}
                </h1>
                <p className="hidden truncate text-xs text-ink-light-muted sm:block">
                  {activeMeta.description}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              {summary?.todayIst && (
                <span className="hidden border border-ink-light/15 bg-night-900 px-2.5 py-1 font-mono text-[10px] tracking-[0.1em] text-ink-light-muted uppercase md:inline-flex">
                  IST · {formatShortDate(summary.todayIst)}
                </span>
              )}
              {summary?.mailer && (
                <button
                  type="button"
                  onClick={() =>
                    validTabIds.has("registrations")
                      ? navigateTab("registrations")
                      : undefined
                  }
                  className={`hidden items-center gap-1.5 border px-2.5 py-1 font-mono text-[10px] tracking-[0.1em] uppercase sm:inline-flex ${
                    summary.mailer.configured
                      ? "border-ok-light/40 bg-ok-light/10 text-ok-light"
                      : "border-gold-400/40 bg-gold-500/10 text-gold-400"
                  } ${validTabIds.has("registrations") ? "cursor-pointer" : "cursor-default"}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      summary.mailer.configured ? "bg-ok-light" : "bg-gold-400"
                    }`}
                  />
                  {summary.mailer.configured ? "SMTP Live" : "SMTP Queued"}
                </button>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1280px] min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {user.mustChangePassword && (
            <button
              type="button"
              onClick={() => navigateTab("security")}
              className="mb-6 flex w-full cursor-pointer items-center justify-between gap-3 border border-gold-400/50 bg-gold-500/10 px-4 py-3 text-left text-sm text-gold-400 transition-colors hover:bg-gold-500/15"
            >
              <span className="inline-flex items-center gap-2">
                <WarningCircle size={16} weight="bold" className="shrink-0" />
                Security action required: rotate your initial password inside Account Security.
              </span>
              <span className="shrink-0 font-mono text-[10px] font-semibold tracking-[0.12em] uppercase underline underline-offset-4">
                Open Security
              </span>
            </button>
          )}

          {notice && (
            <div
              role={notice.type === "err" ? "alert" : "status"}
              className={`mb-6 flex items-center justify-between gap-3 border px-4 py-3 text-sm ${
                notice.type === "ok"
                  ? "border-ok-light/40 bg-ok-light/10 text-ok-light"
                  : "border-err-light/40 bg-err-light/10 text-err-light"
              }`}
            >
              <span className="inline-flex min-w-0 items-center gap-2">
                {notice.type === "ok" ? (
                  <CheckCircle size={16} weight="fill" className="shrink-0" />
                ) : (
                  <WarningCircle size={16} weight="fill" className="shrink-0" />
                )}
                <span className="min-w-0 break-words">{notice.text}</span>
              </span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Dismiss message"
                className="shrink-0 cursor-pointer opacity-80 hover:opacity-100"
              >
                <X size={15} weight="bold" />
              </button>
            </div>
          )}

          {activeTab === "overview" && (
            <AdminOverview
              user={user}
              summary={summary}
              onNavigate={navigateTab}
              onRefresh={refreshSummary}
            />
          )}
          {activeTab === "attendance" && (
            <AttendancePanel flash={flash} onDataChange={refreshSummary} />
          )}
          {activeTab === "registrations" && (
            <RegistrationsPanel
              isRoot={user.role === "root"}
              flash={flash}
              onDataChange={refreshSummary}
            />
          )}
          {activeTab === "projects" && (
            <ProjectsPanel flash={flash} onDataChange={refreshSummary} />
          )}
          {activeTab === "events" && (
            <EventsPanel flash={flash} onDataChange={refreshSummary} />
          )}
          {activeTab === "news" && (
            <NewsPanel flash={flash} onDataChange={refreshSummary} />
          )}
          {activeTab === "newsletter" && (
            <NewsletterPanel flash={flash} onDataChange={refreshSummary} />
          )}
          {activeTab === "playbooks" && (
            <PlaybooksPanel flash={flash} onDataChange={refreshSummary} />
          )}
          {activeTab === "team" && (
            <TeamPanel flash={flash} onDataChange={refreshSummary} />
          )}
          {activeTab === "photos" && (
            <PhotosPanel flash={flash} onDataChange={refreshSummary} />
          )}
          {activeTab === "security" && (
            <SecurityPanel
              isRoot={user.role === "root"}
              flash={flash}
              onPasswordRotated={() => {
                router.refresh();
                void refreshSummary();
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
