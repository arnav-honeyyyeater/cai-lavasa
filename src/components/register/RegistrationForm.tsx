"use client";

import { useState } from "react";
import { CalendarCheck, CheckCircle, EnvelopeSimple, PaperPlaneTilt } from "@phosphor-icons/react";
import { Button } from "@/components/ui/Button";
import { SITE_INFO } from "@/content/site";
import { formatDisplayDate } from "@/lib/date-utils";

export interface CommitteeOption {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  description: string;
}

export interface IntakeSchedule {
  isOpen: boolean;
  cycleLabel: string;
  interviewDate: string | null;
  interviewTime: string | null;
  interviewVenue: string;
}

const YEAR_OPTIONS = [
  "1st Year Undergraduate",
  "2nd Year Undergraduate",
  "3rd Year Undergraduate",
  "4th Year Undergraduate",
  "Postgraduate (MSc / MBA / LLM)",
  "Doctoral / Research Scholar",
];

type FieldErrorKey = "fullName" | "email" | "registerNumber" | "program";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function RegistrationForm({
  committees,
  intake,
}: {
  committees: CommitteeOption[];
  intake?: IntakeSchedule;
}) {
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
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldErrorKey, string>>>({});
  const [result, setResult] = useState<{
    referenceCode: string;
    confirmationEmailStatus: string;
    interviewDate: string | null;
    interviewTime: string | null;
    interviewVenue: string | null;
    message: string;
  } | null>(null);

  function clearFieldError(field: FieldErrorKey) {
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");

    const nextErrors: Partial<Record<FieldErrorKey, string>> = {};
    if (fullName.trim().length < 2) {
      nextErrors.fullName = "Enter your full name.";
    }
    if (!EMAIL_PATTERN.test(email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (registerNumber.trim().length < 3) {
      nextErrors.registerNumber = "Enter your university register number.";
    }
    if (program.trim().length < 2) {
      nextErrors.program = "Enter your programme or department.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setStatus("error");
      setErrorMsg(
        nextErrors.fullName ||
          nextErrors.email ||
          nextErrors.registerNumber ||
          nextErrors.program ||
          "Please review the highlighted fields."
      );
      return;
    }

    setFieldErrors({});
    setStatus("submitting");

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
        interviewDate: data.interviewDate ?? intake?.interviewDate ?? null,
        interviewTime: data.interviewTime ?? intake?.interviewTime ?? null,
        interviewVenue: data.interviewVenue ?? intake?.interviewVenue ?? null,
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

        <div className="mt-5 rounded-[2px] border border-night-950/15 border-l-4 border-l-gold-500 bg-day-50 p-4">
          <p className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-gold-700 uppercase">
            <CalendarCheck size={15} weight="bold" />
            Physical Interview Date
          </p>
          <p className="mt-1 text-base font-bold text-ink-dark">
            {result.interviewDate
              ? formatDisplayDate(result.interviewDate)
              : "To be announced via official email"}
          </p>
          {result.interviewTime && (
            <p className="mt-0.5 font-mono text-xs font-semibold text-ink-dark">
              {result.interviewTime}
            </p>
          )}
          {result.interviewVenue && (
            <p className="mt-1 text-xs text-ink-dark-muted">{result.interviewVenue}</p>
          )}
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
            onChange={(e) => {
              setFullName(e.target.value);
              clearFieldError("fullName");
            }}
            aria-invalid={fieldErrors.fullName ? "true" : undefined}
            aria-describedby={fieldErrors.fullName ? "reg-name-error" : undefined}
            placeholder="Your full name"
            className={`mt-2 h-11 w-full rounded-[2px] border bg-day-50 px-3.5 text-sm text-ink-dark placeholder:text-ink-dark-muted/70 focus:border-cobalt-500 focus:outline-none ${
              fieldErrors.fullName ? "border-err-dark" : "border-ink-dark/25"
            }`}
          />
          {fieldErrors.fullName && (
            <p id="reg-name-error" className="mt-1 text-xs text-err-dark">
              {fieldErrors.fullName}
            </p>
          )}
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
            onChange={(e) => {
              setEmail(e.target.value);
              clearFieldError("email");
            }}
            aria-invalid={fieldErrors.email ? "true" : undefined}
            aria-describedby={fieldErrors.email ? "reg-email-error" : undefined}
            placeholder="name@christuniversity.in"
            className={`mt-2 h-11 w-full rounded-[2px] border bg-day-50 px-3.5 text-sm text-ink-dark placeholder:text-ink-dark-muted/70 focus:border-cobalt-500 focus:outline-none ${
              fieldErrors.email ? "border-err-dark" : "border-ink-dark/25"
            }`}
          />
          {fieldErrors.email && (
            <p id="reg-email-error" className="mt-1 text-xs text-err-dark">
              {fieldErrors.email}
            </p>
          )}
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
            onChange={(e) => {
              setRegisterNumber(e.target.value);
              clearFieldError("registerNumber");
            }}
            aria-invalid={fieldErrors.registerNumber ? "true" : undefined}
            aria-describedby={fieldErrors.registerNumber ? "reg-num-error" : undefined}
            placeholder="e.g. 24112001"
            className={`mt-2 h-11 w-full rounded-[2px] border bg-day-50 px-3.5 text-sm text-ink-dark placeholder:text-ink-dark-muted/70 focus:border-cobalt-500 focus:outline-none ${
              fieldErrors.registerNumber ? "border-err-dark" : "border-ink-dark/25"
            }`}
          />
          {fieldErrors.registerNumber && (
            <p id="reg-num-error" className="mt-1 text-xs text-err-dark">
              {fieldErrors.registerNumber}
            </p>
          )}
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
            onChange={(e) => {
              setProgram(e.target.value);
              clearFieldError("program");
            }}
            aria-invalid={fieldErrors.program ? "true" : undefined}
            aria-describedby={fieldErrors.program ? "reg-prog-error" : undefined}
            placeholder="e.g. BCA, B.Tech, Law, BBA"
            className={`mt-2 h-11 w-full rounded-[2px] border bg-day-50 px-3.5 text-sm text-ink-dark placeholder:text-ink-dark-muted/70 focus:border-cobalt-500 focus:outline-none ${
              fieldErrors.program ? "border-err-dark" : "border-ink-dark/25"
            }`}
          />
          {fieldErrors.program && (
            <p id="reg-prog-error" className="mt-1 text-xs text-err-dark">
              {fieldErrors.program}
            </p>
          )}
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
