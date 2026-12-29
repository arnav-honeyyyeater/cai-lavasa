import Link from "next/link";
import { ArrowLeft, CalendarCheck, EnvelopeSimple, LockSimple } from "@phosphor-icons/react/dist/ssr";
import { getPublicCommittees, getPublicRegistrationSettings } from "@/lib/public-data";
import { formatDisplayDate } from "@/lib/date-utils";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { RegistrationForm } from "@/components/register/RegistrationForm";
import { Button } from "@/components/ui/Button";
import { SITE_INFO } from "@/content/site";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Member Registration",
  description:
    "Apply to join the Centre for Artificial Intelligence at CHRIST (Deemed to be University), Pune Lavasa.",
};

export default async function RegisterPage() {
  const [committees, settings] = await Promise.all([
    getPublicCommittees(),
    getPublicRegistrationSettings(),
  ]);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[linear-gradient(to_bottom,var(--color-day-50)_50%,var(--color-night-950)_50%)] text-ink-dark">
      <SiteHeader defaultTheme="day" />
      <div data-rubberband="" className="flex flex-1 flex-col">
        <main data-theme="day" className="mx-auto w-full max-w-[1320px] flex-1 px-4 pt-28 pb-24 sm:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-ink-dark-muted hover:text-cobalt-500"
        >
          <ArrowLeft size={14} weight="bold" />
          Back to home
        </Link>

        <div className="mt-6">
          <p className="font-mono text-xs font-medium tracking-[0.06em] text-gold-700 uppercase">
            {settings.cycleLabel}
          </p>
          <h1 className="mt-4 text-4xl font-bold leading-[1.06] tracking-tight text-ink-dark sm:text-5xl">
            Join CAI Lavasa
          </h1>
          <p className="mt-3 max-w-[60ch] text-base leading-relaxed text-ink-dark-muted">
            Register your interest in joining one of the seven Centre for Artificial
            Intelligence committees at Block 4 Innovation Centre.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7 lg:order-2">
            {settings.isOpen ? (
              <RegistrationForm committees={committees} intake={settings} />
            ) : (
              <div className="rounded-[2px] border border-ink-dark/15 bg-day-white p-8 sm:p-10">
                <div className="flex items-center gap-2 text-gold-700">
                  <LockSimple size={20} weight="bold" />
                  <p className="font-mono text-xs font-semibold tracking-[0.08em] uppercase">
                    Registrations Currently Closed
                  </p>
                </div>
                <h2 className="mt-3 text-2xl font-bold text-ink-dark">
                  Intake window is closed
                </h2>
                <p className="mt-2 max-w-[56ch] text-sm leading-relaxed text-ink-dark-muted">
                  {settings.closedMessage}
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button href="/newsletter" variant="primary" tone="day">
                    Subscribe to newsletter
                  </Button>
                  <Button href="/team" variant="secondary" tone="day">
                    Explore committees &amp; people
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 lg:order-1">
            {settings.isOpen && settings.interviewDate && (
              <div className="mb-8 rounded-[2px] border border-night-950/15 border-l-4 border-l-gold-500 bg-day-white p-5">
                <div className="flex items-center gap-2 font-mono text-xs font-semibold text-gold-700 uppercase">
                  <CalendarCheck size={16} weight="bold" />
                  Physical Interview Schedule
                </div>
                <p className="mt-2 text-lg font-bold text-ink-dark">
                  {formatDisplayDate(settings.interviewDate)}
                </p>
                {settings.interviewTime && (
                  <p className="mt-1 font-mono text-xs font-semibold text-ink-dark">
                    {settings.interviewTime}
                  </p>
                )}
                <p className="mt-1 text-xs leading-relaxed text-ink-dark-muted">
                  {settings.interviewVenue}
                </p>
                <p className="mt-3 border-t border-ink-dark/10 pt-2.5 text-xs text-ink-dark-muted">
                  Confirmed applicants receive this interview schedule and reporting
                  protocol by email from {SITE_INFO.email}.
                </p>
              </div>
            )}

            <div className="space-y-3 border-t border-ink-dark/12 pt-6">
              <p className="font-mono text-xs font-semibold text-ink-dark uppercase">
                Available Committees
              </p>
              <ul className="space-y-2 text-sm text-ink-dark-muted">
                {committees.map((c) => (
                  <li key={c.id} className="flex items-baseline gap-2">
                    <span className="font-mono text-xs font-semibold text-gold-700">
                      {c.code}
                    </span>
                    <span>
                      {c.name}
                      {c.subtitle.toLowerCase() !== c.name.toLowerCase() ? ` (${c.subtitle})` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8 rounded-[2px] border border-ink-dark/12 bg-day-100 p-5">
              <p className="font-mono text-xs text-ink-dark-muted">Official Correspondence</p>
              <a
                href={`mailto:${SITE_INFO.email}`}
                className="mt-1 inline-flex items-center gap-2 text-sm font-semibold text-cobalt-500 hover:underline"
              >
                <EnvelopeSimple size={16} weight="bold" />
                {SITE_INFO.email}
              </a>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
      </div>
    </div>
  );
}
