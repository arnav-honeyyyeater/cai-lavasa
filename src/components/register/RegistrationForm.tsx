"use client";

import { useState } from "react";
import { CheckCircle, EnvelopeSimple, PaperPlaneTilt } from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { SITE_INFO } from "@/content/site";

export interface CommitteeOption {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  description: string;
}

const YEAR_OPTIONS = [
  "1st Year Undergraduate",
  "2nd Year Undergraduate",
  "3rd Year Undergraduate",
  "4th Year Undergraduate",
  "Postgraduate (MSc / MBA / LLM)",
  "Doctoral / Research Scholar",
];

export function RegistrationForm({ committees }: { committees: CommitteeOption[] }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [registerNumber, setRegisterNumber] = useState("");
  const [program, setProgram] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState(YEAR_OPTIONS[0]);
  const [preferredCommitteeId, setPreferredCommitteeId] = useState("");
  const [interests, setInterests] = useState("");
  const [website, setWebsite] = useState(""); // honeypot

  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [result, setResult] = useState<{
    referenceCode: string;
    confirmationEmailStatus: string;
    message: string;
  } | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("submitting");
    setErrorMsg("");

    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          registerNumber,
          program,
          yearOfStudy,
          preferredCommitteeId: preferredCommitteeId || null,
          interests: interests.trim() || undefined,
          website,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setErrorMsg(data.error || "Unable to submit registration right now.");
        return;
      }
      setStatus("success");
      setResult({
        referenceCode: data.referenceCode,
        confirmationEmailStatus: data.confirmationEmailStatus,
        message: data.message,
      });
    } catch {
      setStatus("error");
      setErrorMsg("Network error while submitting your registration. Please try again.");
    }
  }

  if (status === "success" && result) {
    return (
      <div className="rounded-[2px] border border-ok-dark/30 bg-day-white p-8">
        <div className="flex items-center gap-2.5 text-ok-dark">
          <CheckCircle size={22} weight="fill" />
          <p className="font-mono text-xs font-semibold tracking-[0.06em] uppercase">
            Application Recorded
          </p>
        </div>
        <h2 className="mt-3 text-2xl font-bold text-ink-dark">
          Welcome, {fullName}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-dark-muted">{result.message}</p>

        <div className="mt-6 grid grid-cols-1 gap-4 border-y border-ink-dark/10 py-4 sm:grid-cols-2">
          <div>
            <p className="font-mono text-xs text-ink-dark-muted">Reference ID</p>
            <p className="mt-1 font-mono text-base font-bold text-ink-dark">
              {result.referenceCode}
            </p>
          </div>
          <div>
            <p className="font-mono text-xs text-ink-dark-muted">Confirmation Email</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-ink-dark">
              <EnvelopeSimple size={15} weight="bold" className="text-cobalt-500" />
              {result.confirmationEmailStatus === "sent"
                ? `Sent from ${SITE_INFO.email}`
                : `Queued from ${SITE_INFO.email}`}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Button href="/" variant="primary" tone="day">
            Return home
          </Button>
          <Button href="/team" variant="secondary" tone="day">
            Explore committees & people
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-6 rounded-[2px] border border-ink-dark/12 bg-day-white p-7 sm:p-9"
      noValidate
    >
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="reg-name" className="block font-mono text-xs font-medium text-ink-dark">
            Full Name
          </label>
          <input
            id="reg-name"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your full name"
            className="mt-2 h-11 w-full rounded-[2px] border border-ink-dark/25 bg-day-50 px-3.5 text-sm text-ink-dark placeholder:text-ink-dark-muted/70 focus:border-cobalt-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="reg-email" className="block font-mono text-xs font-medium text-ink-dark">
            University Email
          </label>
          <input
            id="reg-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@christuniversity.in"
            className="mt-2 h-11 w-full rounded-[2px] border border-ink-dark/25 bg-day-50 px-3.5 text-sm text-ink-dark placeholder:text-ink-dark-muted/70 focus:border-cobalt-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div>
          <label htmlFor="reg-num" className="block font-mono text-xs font-medium text-ink-dark">
            Register Number
          </label>
          <input
            id="reg-num"
            type="text"
            required
            value={registerNumber}
            onChange={(e) => setRegisterNumber(e.target.value)}
            placeholder="e.g. 24112001"
            className="mt-2 h-11 w-full rounded-[2px] border border-ink-dark/25 bg-day-50 px-3.5 text-sm text-ink-dark placeholder:text-ink-dark-muted/70 focus:border-cobalt-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="reg-prog" className="block font-mono text-xs font-medium text-ink-dark">
            Programme / Department
          </label>
          <input
            id="reg-prog"
            type="text"
            required
            value={program}
            onChange={(e) => setProgram(e.target.value)}
            placeholder="e.g. BCA, B.Tech, Law, BBA"
            className="mt-2 h-11 w-full rounded-[2px] border border-ink-dark/25 bg-day-50 px-3.5 text-sm text-ink-dark placeholder:text-ink-dark-muted/70 focus:border-cobalt-500 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="reg-year" className="block font-mono text-xs font-medium text-ink-dark">
            Year of Study
          </label>
          <select
            id="reg-year"
            value={yearOfStudy}
            onChange={(e) => setYearOfStudy(e.target.value)}
            className="mt-2 h-11 w-full rounded-[2px] border border-ink-dark/25 bg-day-50 px-3 text-sm text-ink-dark focus:border-cobalt-500 focus:outline-none"
          >
            {YEAR_OPTIONS.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="reg-committee" className="block font-mono text-xs font-medium text-ink-dark">
          Preferred Committee
        </label>
        <select
          id="reg-committee"
          value={preferredCommitteeId}
          onChange={(e) => setPreferredCommitteeId(e.target.value)}
          className="mt-2 h-11 w-full rounded-[2px] border border-ink-dark/25 bg-day-50 px-3 text-sm text-ink-dark focus:border-cobalt-500 focus:outline-none"
        >
          <option value="">Open to any committee</option>
          {committees.map((c) => (
            <option key={c.id} value={c.id}>
              {c.code}: {c.name} ({c.subtitle})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="reg-interests" className="block font-mono text-xs font-medium text-ink-dark">
          Skills or Interests (optional)
        </label>
        <textarea
          id="reg-interests"
          rows={3}
          value={interests}
          onChange={(e) => setInterests(e.target.value)}
          placeholder="Briefly share what you would like to build, research, or organize with CAI Lavasa."
          className="mt-2 w-full rounded-[2px] border border-ink-dark/25 bg-day-50 p-3.5 text-sm text-ink-dark placeholder:text-ink-dark-muted/70 focus:border-cobalt-500 focus:outline-none"
        />
        <p className="mt-1.5 text-xs text-ink-dark-muted">
          Committee-specific screening questions will be shared during onboarding.
        </p>
      </div>

      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="hidden"
        aria-hidden="true"
      />

      {status === "error" && (
        <p role="alert" className="text-sm font-medium text-err-dark">
          {errorMsg}
        </p>
      )}

      <div className="flex flex-col items-start justify-between gap-4 border-t border-ink-dark/10 pt-5 sm:flex-row sm:items-center">
        <p className="text-xs text-ink-dark-muted">
          Confirmations are dispatched from{" "}
          <span className="font-mono text-ink-dark">{SITE_INFO.email}</span>.
        </p>
        <Button type="submit" variant="primary" tone="day" disabled={status === "submitting"}>
          <PaperPlaneTilt size={15} weight="bold" />
          {status === "submitting" ? "Submitting..." : "Submit registration"}
        </Button>
      </div>
    </form>
  );
}
