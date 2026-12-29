import nodemailer from "nodemailer";
import { formatDisplayDate } from "./date-utils";

export interface MailResult {
  status: "sent" | "queued" | "failed";
  message: string;
}

const DEFAULT_SMTP_USER = "ai.lavasa@christuniversity.in";
const DEFAULT_SMTP_FROM = "Centre for AI, CHRIST Lavasa <ai.lavasa@christuniversity.in>";
const DEFAULT_VENUE = "Block 4, First Floor, Innovation Centre, CHRIST Pune Lavasa";

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE !== "false";
  const user = process.env.SMTP_USER?.trim() || DEFAULT_SMTP_USER;
  const pass = process.env.SMTP_PASS?.trim() || "";
  const from = process.env.SMTP_FROM?.trim() || DEFAULT_SMTP_FROM;
  const testRedirectTo = process.env.SMTP_TEST_REDIRECT_TO?.trim() || "";
  return { host, port, secure, user, pass, from, testRedirectTo };
}

function createTransporter() {
  const cfg = getSmtpConfig();
  return nodemailer.createTransport({
    host: cfg.host,
    port: cfg.port,
    secure: cfg.secure,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
    auth: {
      user: cfg.user,
      pass: cfg.pass,
    },
  });
}

export function isMailerConfigured(): boolean {
  const cfg = getSmtpConfig();
  return Boolean(cfg.user && cfg.pass);
}

export function getMailerStatus() {
  const cfg = getSmtpConfig();
  return {
    configured: Boolean(cfg.user && cfg.pass),
    senderEmail: cfg.user,
    fromHeader: cfg.from,
    host: cfg.host,
    port: cfg.port,
    testRedirectTo: cfg.testRedirectTo || null,
  };
}

export async function verifySmtpConnection(): Promise<{
  ok: boolean;
  configured: boolean;
  message: string;
}> {
  const cfg = getSmtpConfig();
  if (!cfg.pass) {
    return {
      ok: false,
      configured: false,
      message: `SMTP_PASS for ${cfg.user} is not set in .env yet. Emails remain safely queued until configured.`,
    };
  }
  try {
    const transporter = createTransporter();
    await transporter.verify();
    return {
      ok: true,
      configured: true,
      message: `SMTP verified with ${cfg.host}:${cfg.port} as ${cfg.user}.`,
    };
  } catch (err) {
    const raw = err instanceof Error ? err.message : "SMTP verification failed.";
    const hint = /EAUTH|535|Username and Password/i.test(raw)
      ? " Check that SMTP_PASS is a valid Google Workspace App Password."
      : "";
    return {
      ok: false,
      configured: true,
      message: `${raw}${hint}`,
    };
  }
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatIstTimestamp(value?: Date | string): string {
  const dt = value ? new Date(value) : new Date();
  if (Number.isNaN(dt.getTime())) return "Recorded";
  return `${new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(dt)} IST`;
}

function wrapEmailLayout(
  title: string,
  classification: string,
  bodyHtml: string
): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
</head>
<body style="margin:0;padding:24px 12px;background:#f4f6fa;color:#0a1530;font-family:Arial,Helvetica,sans-serif;-webkit-font-smoothing:antialiased;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #cfd6e4;border-collapse:collapse;">
    <tr>
      <td style="height:4px;background:#c9a148;font-size:0;line-height:0;">&nbsp;</td>
    </tr>
    <tr>
      <td style="padding:26px 32px;background:#00001c;color:#f2f4f8;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
          <tr>
            <td style="vertical-align:top;">
              <div style="font-size:10px;font-weight:700;letter-spacing:0.16em;color:#e2c174;text-transform:uppercase;">CHRIST (Deemed to be University) &middot; Pune Lavasa Campus</div>
              <div style="margin-top:8px;font-size:22px;font-weight:700;letter-spacing:-0.01em;color:#f2f4f8;line-height:1.2;">Centre for Artificial Intelligence</div>
            </td>
          </tr>
          <tr>
            <td style="padding-top:14px;">
              <span style="display:inline-block;border:1px solid rgba(226,193,116,0.55);padding:4px 10px;font-family:'Courier New',Courier,monospace;font-size:10px;font-weight:700;letter-spacing:0.12em;color:#e2c174;text-transform:uppercase;">${escapeHtml(classification)}</span>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:28px 32px;font-size:14px;line-height:1.65;color:#0a1530;">
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td style="padding:20px 32px;background:#eef1f7;border-top:1px solid #d9dfe9;font-size:11px;line-height:1.6;color:#46516b;">
        <strong style="color:#0a1530;">Block 4, First Floor, Innovation Centre</strong><br>
        CHRIST (Deemed to be University), Pune Lavasa Campus, Maharashtra<br>
        Official Correspondence: <a href="mailto:ai.lavasa@christuniversity.in" style="color:#2e6fb7;text-decoration:none;font-weight:700;">ai.lavasa@christuniversity.in</a><br>
        <span style="display:inline-block;margin-top:6px;color:#5c667d;">This is an official automated acknowledgement issued by the Centre for Artificial Intelligence. Do not share or transfer your Reference ID.</span>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendMail(params: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<MailResult> {
  const cfg = getSmtpConfig();
  if (!cfg.pass) {
    return {
      status: "queued",
      message: `SMTP_PASS for ${cfg.user} is not configured yet; email queued.`,
    };
  }

  try {
    const transporter = createTransporter();
    const isRedirected =
      Boolean(cfg.testRedirectTo) &&
      cfg.testRedirectTo.toLowerCase() !== params.to.toLowerCase();
    const targetTo = cfg.testRedirectTo || params.to;
    const subject = isRedirected
      ? `[TEST -> ${params.to}] ${params.subject}`
      : params.subject;

    await transporter.sendMail({
      from: cfg.from,
      to: targetTo,
      subject,
      html: params.html,
      text: params.text,
      ...(isRedirected
        ? { headers: { "X-Original-Recipient": params.to } }
        : {}),
    });
    return {
      status: "sent",
      message: cfg.testRedirectTo
        ? `Email delivered to test inbox ${cfg.testRedirectTo}.`
        : "Email delivered.",
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Email delivery failed.";
    return { status: "failed", message };
  }
}

export interface RegistrationEmailParams {
  fullName: string;
  registerNumber: string;
  program: string;
  yearOfStudy?: string | null;
  preferredCommitteeName: string | null;
  referenceCode: string;
  cycleLabel?: string | null;
  interviewDate?: string | null;
  interviewTime?: string | null;
  interviewVenue?: string | null;
  instructions?: string | null;
  submittedAt?: Date | string;
}

/** Pure institutional email renderer used for live delivery AND admin iframe preview. */
export function renderRegistrationConfirmationEmail(
  params: RegistrationEmailParams
): { subject: string; html: string; text: string } {
  const committee = params.preferredCommitteeName || "Open to any committee";
  const cycle = params.cycleLabel?.trim() || "Membership Intake";
  const venue = params.interviewVenue?.trim() || DEFAULT_VENUE;
  const formattedInterviewDate = params.interviewDate
    ? formatDisplayDate(params.interviewDate)
    : "To be announced via official email";
  const interviewTime = params.interviewTime?.trim() || "";
  const extraInstructions = params.instructions?.trim() || "";
  const submittedLabel = formatIstTimestamp(params.submittedAt);
  const programmeLabel = params.yearOfStudy?.trim()
    ? `${params.program} (${params.yearOfStudy.trim()})`
    : params.program;

  const subject = params.interviewDate
    ? `CAI Lavasa Intake Confirmation & Physical Interview (${params.referenceCode})`
    : `CAI Lavasa Membership Registration Received (${params.referenceCode})`;

  const directives = [
    "In-person attendance at the scheduled physical interview is mandatory for committee selection and onboarding.",
    "Report at least 10 minutes prior to the scheduled time carrying your valid CHRIST University Student ID card.",
    `Quote your Reference ID (${params.referenceCode}) at the verification desk upon arrival.`,
    ...(extraInstructions ? [extraInstructions] : []),
  ];

  const directivesHtml = directives
    .map(
      (line, idx) =>
        `<tr>
          <td style="width:22px;vertical-align:top;padding:3px 0;font-family:'Courier New',Courier,monospace;font-size:12px;font-weight:700;color:#866114;">${idx + 1}.</td>
          <td style="vertical-align:top;padding:3px 0;font-size:12px;line-height:1.55;color:#1e293b;">${escapeHtml(line)}</td>
        </tr>`
    )
    .join("");

  const html = wrapEmailLayout(
    subject,
    "Official Membership Intake Acknowledgement",
    `
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background:#eef1f7;border:1px solid #d9dfe9;margin-bottom:22px;">
      <tr>
        <td style="padding:12px 16px;vertical-align:middle;">
          <div style="font-size:10px;letter-spacing:0.12em;color:#46516b;text-transform:uppercase;font-weight:700;">Reference ID</div>
          <div style="margin-top:2px;font-family:'Courier New',Courier,monospace;font-size:16px;font-weight:700;color:#0a1530;letter-spacing:0.06em;">${escapeHtml(params.referenceCode)}</div>
        </td>
        <td style="padding:12px 16px;text-align:right;vertical-align:middle;">
          <span style="display:inline-block;background:#0a1530;color:#e2c174;padding:5px 10px;font-family:'Courier New',Courier,monospace;font-size:10px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;">Application Received</span>
        </td>
      </tr>
    </table>

    <p style="margin:0 0 12px;font-size:14px;color:#0a1530;">Dear <strong>${escapeHtml(params.fullName)}</strong>,</p>
    <p style="margin:0 0 20px;font-size:14px;line-height:1.65;color:#27324a;">
      Your application for <strong>${escapeHtml(cycle)}</strong> at the Centre for Artificial Intelligence, CHRIST (Deemed to be University), Pune Lavasa Campus has been formally recorded. Please review your mandatory physical interview schedule and reporting protocol below.
    </p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 22px;background:#f8f9fc;border:1px solid #cfd6e4;border-left:4px solid #c9a148;">
      <tr>
        <td style="padding:10px 18px;background:#0a1530;color:#f2f4f8;font-family:'Courier New',Courier,monospace;font-size:10px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;">
          Mandatory Physical Interview Schedule
        </td>
      </tr>
      <tr>
        <td style="padding:18px;">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr>
              <td style="padding-bottom:10px;">
                <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;color:#866114;text-transform:uppercase;">Physical Interview Date</div>
                <div style="margin-top:3px;font-size:18px;font-weight:700;color:#0a1530;">${escapeHtml(formattedInterviewDate)}</div>
              </td>
            </tr>
            ${
              interviewTime
                ? `<tr>
                    <td style="padding-bottom:10px;">
                      <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;color:#46516b;text-transform:uppercase;">Reporting Time</div>
                      <div style="margin-top:2px;font-size:14px;font-weight:700;color:#0a1530;">${escapeHtml(interviewTime)}</div>
                    </td>
                  </tr>`
                : ""
            }
            <tr>
              <td style="padding-bottom:14px;border-bottom:1px solid #d9dfe9;">
                <div style="font-size:10px;font-weight:700;letter-spacing:0.12em;color:#46516b;text-transform:uppercase;">Venue</div>
                <div style="margin-top:2px;font-size:13px;font-weight:700;color:#0a1530;">${escapeHtml(venue)}</div>
              </td>
            </tr>
            <tr>
              <td style="padding-top:12px;">
                <div style="margin-bottom:6px;font-size:10px;font-weight:700;letter-spacing:0.12em;color:#0a1530;text-transform:uppercase;">Mandatory Reporting Directives</div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                  ${directivesHtml}
                </table>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <div style="margin:0 0 8px;font-family:'Courier New',Courier,monospace;font-size:10px;font-weight:700;letter-spacing:0.14em;color:#46516b;text-transform:uppercase;">Applicant Dossier</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:0 0 22px;border:1px solid #d9dfe9;border-collapse:collapse;font-size:13px;">
      <tr>
        <td style="padding:9px 14px;width:40%;background:#f7f8fb;border-bottom:1px solid #d9dfe9;color:#46516b;">Applicant Name</td>
        <td style="padding:9px 14px;border-bottom:1px solid #d9dfe9;color:#0a1530;font-weight:700;">${escapeHtml(params.fullName)}</td>
      </tr>
      <tr>
        <td style="padding:9px 14px;background:#f7f8fb;border-bottom:1px solid #d9dfe9;color:#46516b;">Register Number</td>
        <td style="padding:9px 14px;border-bottom:1px solid #d9dfe9;font-family:'Courier New',Courier,monospace;color:#0a1530;">${escapeHtml(params.registerNumber)}</td>
      </tr>
      <tr>
        <td style="padding:9px 14px;background:#f7f8fb;border-bottom:1px solid #d9dfe9;color:#46516b;">Programme &amp; Year</td>
        <td style="padding:9px 14px;border-bottom:1px solid #d9dfe9;color:#0a1530;">${escapeHtml(programmeLabel)}</td>
      </tr>
      <tr>
        <td style="padding:9px 14px;background:#f7f8fb;border-bottom:1px solid #d9dfe9;color:#46516b;">Preferred Committee</td>
        <td style="padding:9px 14px;border-bottom:1px solid #d9dfe9;color:#0a1530;font-weight:700;">${escapeHtml(committee)}</td>
      </tr>
      <tr>
        <td style="padding:9px 14px;background:#f7f8fb;border-bottom:1px solid #d9dfe9;color:#46516b;">Intake Cycle</td>
        <td style="padding:9px 14px;border-bottom:1px solid #d9dfe9;color:#0a1530;">${escapeHtml(cycle)}</td>
      </tr>
      <tr>
        <td style="padding:9px 14px;background:#f7f8fb;color:#46516b;">Submitted</td>
        <td style="padding:9px 14px;color:#0a1530;">${escapeHtml(submittedLabel)}</td>
      </tr>
    </table>

    <p style="margin:0 0 14px;font-size:13px;line-height:1.6;color:#27324a;">
      Retain this email for verification. Should any rescheduling be required due to university academic timetables, official notice will be issued exclusively from <a href="mailto:ai.lavasa@christuniversity.in" style="color:#2e6fb7;text-decoration:none;font-weight:700;">ai.lavasa@christuniversity.in</a>.
    </p>
    <p style="margin:0;font-size:13px;color:#0a1530;">
      Regards,<br>
      <strong>Core Committee &amp; Faculty Coordinators</strong><br>
      Centre for Artificial Intelligence, CHRIST Pune Lavasa
    </p>`
  );

  const text = [
    "CHRIST (Deemed to be University) | Pune Lavasa Campus",
    "Centre for Artificial Intelligence",
    "OFFICIAL MEMBERSHIP INTAKE ACKNOWLEDGEMENT",
    "------------------------------------------------------------",
    `Reference ID: ${params.referenceCode}`,
    "Status: APPLICATION RECEIVED",
    "",
    `Dear ${params.fullName},`,
    "",
    `Your application for ${cycle} has been formally recorded.`,
    "",
    "MANDATORY PHYSICAL INTERVIEW SCHEDULE",
    `Date: ${formattedInterviewDate}`,
    ...(interviewTime ? [`Reporting Time: ${interviewTime}`] : []),
    `Venue: ${venue}`,
    "",
    "Mandatory Reporting Directives:",
    ...directives.map((d, i) => `${i + 1}. ${d}`),
    "",
    "APPLICANT DOSSIER",
    `Applicant Name: ${params.fullName}`,
    `Register Number: ${params.registerNumber}`,
    `Programme & Year: ${programmeLabel}`,
    `Preferred Committee: ${committee}`,
    `Intake Cycle: ${cycle}`,
    `Submitted: ${submittedLabel}`,
    "",
    "Official Correspondence: ai.lavasa@christuniversity.in",
    "Block 4, First Floor, Innovation Centre, CHRIST Pune Lavasa",
  ].join("\n");

  return { subject, html, text };
}

export async function sendRegistrationConfirmationEmail(
  params: RegistrationEmailParams & { to: string }
): Promise<MailResult> {
  const rendered = renderRegistrationConfirmationEmail(params);
  return sendMail({
    to: params.to,
    subject: rendered.subject,
    html: rendered.html,
    text: rendered.text,
  });
}

export async function sendNewsletterWelcomeEmail(to: string): Promise<MailResult> {
  const subject = "Subscribed to the Centre for AI Lavasa Newsletter";
  const html = wrapEmailLayout(
    subject,
    "Newsletter Dispatch Subscription",
    `<p style="margin:0 0 14px;">Hello,</p>
     <p style="margin:0 0 14px;">You are now subscribed to dispatches from the Centre for Artificial Intelligence at CHRIST (Deemed to be University), Pune Lavasa.</p>
     <p style="margin:0 0 14px;">You will receive new newsletter editions, workshop announcements, intake notices, and field outreach highlights from Block 4 Innovation Centre.</p>
     <p style="margin:0;">Regards,<br><strong>Centre for AI, CHRIST Pune Lavasa</strong></p>`
  );
  const text = [
    "Hello,",
    "",
    "You are now subscribed to dispatches from the Centre for Artificial Intelligence at CHRIST Pune Lavasa.",
    "Follow @cai.christlavasa or write to ai.lavasa@christuniversity.in.",
  ].join("\n");

  return sendMail({ to, subject, html, text });
}

export async function sendNewsletterIssueEmail(params: {
  to: string;
  issueLabel: string;
  title: string;
  excerpt: string;
  issueUrl: string;
}): Promise<MailResult> {
  const subject = `${params.issueLabel}: ${params.title} | CAI Lavasa`;
  const html = wrapEmailLayout(
    subject,
    `${params.issueLabel} Dispatch`,
    `<p style="margin:0 0 8px;font-family:'Courier New',Courier,monospace;font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#866114;font-weight:700;">${escapeHtml(params.issueLabel)}</p>
     <h1 style="margin:0 0 14px;font-size:22px;line-height:1.25;color:#0a1530;">${escapeHtml(params.title)}</h1>
     <p style="margin:0 0 20px;color:#46516b;">${escapeHtml(params.excerpt)}</p>
     <p style="margin:0;"><a href="${escapeHtml(params.issueUrl)}" style="display:inline-block;padding:12px 22px;background:#00001c;color:#e2c174;text-decoration:none;font-family:'Courier New',Courier,monospace;font-size:11px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;border:1px solid #c9a148;">Read full issue online</a></p>`
  );
  const text = [
    `${params.issueLabel}: ${params.title}`,
    "",
    params.excerpt,
    "",
    `Read online: ${params.issueUrl}`,
  ].join("\n");

  return sendMail({ to: params.to, subject, html, text });
}
