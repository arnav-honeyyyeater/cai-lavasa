"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { CaiMark } from "@/components/site/disc";

export type AdminRole = "root" | "documentation" | "media";
export type AdminSectionId =
  | "overview"
  | "events"
  | "gallery"
  | "newsletters"
  | "social"
  | "attendance"
  | "documents"
  | "tables"
  | "subscribers";

export const ADMIN_SECTIONS: { id: AdminSectionId; label: string; roles: AdminRole[] }[] = [
  { id: "overview", label: "Overview", roles: ["root"] },
  { id: "events", label: "Events", roles: ["root", "media"] },
  { id: "gallery", label: "Gallery", roles: ["root", "media"] },
  { id: "newsletters", label: "Newsletters", roles: ["root", "media"] },
  { id: "social", label: "Instagram", roles: ["root", "media"] },
  { id: "attendance", label: "Attendance", roles: ["root", "documentation"] },
  { id: "documents", label: "Documents", roles: ["root", "documentation"] },
  { id: "tables", label: "Tables", roles: ["root", "documentation"] },
  { id: "subscribers", label: "Subscribers", roles: ["root"] },
];

export function roleLabel(role: AdminRole) {
  if (role === "root") return "Root";
  if (role === "documentation") return "Documentation";
  return "Media & Graphics";
}

export function availableSections(role: AdminRole) {
  const sections = ADMIN_SECTIONS.filter((section) => section.roles.includes(role));
  return role === "root" ? sections : sections.filter((section) => section.id !== "overview");
}

export function AdminLoginShell({ children }: { children: ReactNode }) {
  return (
    <main className="admin-shell">
      <div className="admin-login-wrap">
        <div className="admin-login-card">{children}</div>
      </div>
    </main>
  );
}

export function AdminBrandMark({ className = "brand-mark" }: { className?: string }) {
  return <CaiMark className={className} />;
}

export function AdminPanelShell({
  role,
  activeSection,
  onSectionChange,
  onLogout,
  loggingOut,
  children,
}: {
  role: AdminRole;
  activeSection: AdminSectionId;
  onSectionChange: (section: AdminSectionId) => void;
  onLogout: () => void;
  loggingOut: boolean;
  children: ReactNode;
}) {
  const sections = availableSections(role);

  return (
    <main className="admin-shell">
      <div className="admin-topbar">
        <div className="admin-topbar-inner">
          <Link href="/" className="admin-brand" aria-label="CAI Lavasa — back to site">
            <AdminBrandMark />
            <span className="admin-brand-copy">
              <strong>CAI Lavasa</strong>
              <span>Centre for Artificial Intelligence</span>
            </span>
          </Link>
          <div className="admin-topbar-actions">
            <span className="admin-role-pill">{roleLabel(role)}</span>
            <Link href="/" className="admin-secondary" style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }}>
              View site
            </Link>
            <button type="button" className="admin-secondary" onClick={onLogout} disabled={loggingOut}>
              {loggingOut ? "Signing out…" : "Log out"}
            </button>
          </div>
        </div>
      </div>

      <div className="admin-layout">
        <aside className="admin-sidebar" aria-label="Admin sections">
          <h2>Manage</h2>
          <nav className="admin-nav" aria-label="CAI admin">
            {sections.map((section) => (
              <button
                key={section.id}
                type="button"
                aria-current={activeSection === section.id ? "true" : undefined}
                onClick={() => onSectionChange(section.id)}
              >
                {section.label}
                <span aria-hidden="true">→</span>
              </button>
            ))}
          </nav>
        </aside>
        <section className="admin-main">{children}</section>
      </div>
    </main>
  );
}

export function AdminCard({
  title,
  description,
  children,
  action,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="admin-card" aria-label={title}>
      <div className="admin-card-head">
        <div>
          <h2>{title}</h2>
          {description ? <p>{description}</p> : null}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function PublishedBadge({ published }: { published: boolean }) {
  return <span className={published ? "admin-badge published" : "admin-badge"}>{published ? "Published" : "Draft"}</span>;
}
