import Link from "next/link";
import { ArrowLeft, EnvelopeSimple } from "@phosphor-icons/react/dist/ssr";
import { getPublicCommittees } from "@/lib/public-data";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { RegistrationForm } from "@/components/register/RegistrationForm";
import { SITE_INFO } from "@/content/site";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Member Registration",
  description:
    "Apply to join the Centre for Artificial Intelligence at CHRIST (Deemed to be University), Pune Lavasa.",
};

export default async function RegisterPage() {
  const committees = await getPublicCommittees();

  return (
    <div className="flex min-h-[100dvh] flex-col bg-day-50 text-ink-dark">
      <SiteHeader defaultTheme="day" />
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
            Student Membership Intake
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
            <RegistrationForm committees={committees} />
          </div>

          <div className="lg:col-span-5 lg:order-1">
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
  );
}
