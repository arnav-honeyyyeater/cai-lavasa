import nodemailer from "nodemailer";

export interface MailResult {
  status: "sent" | "queued" | "failed";
  message: string;
}

const DEFAULT_SMTP_USER = "ai.lavasa@christuniversity.in";
const DEFAULT_SMTP_FROM = "Centre for AI, CHRIST Lavasa <ai.lavasa@christuniversity.in>";

function getSmtpConfig() {
  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE !== "false";
  const user = process.env.SMTP_USER?.trim() || DEFAULT_SMTP_USER;
  const pass = process.env.SMTP_PASS?.trim() || "";
  const from = process.env.SMTP_FROM?.trim() || DEFAULT_SMTP_FROM;
  return { host, port, secure, user, pass, from };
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
  };
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrapEmailLayout(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>${escapeHtml(title)}</title></head>
<body style="margin:0;padding:24px;background:#f7f8fb;color:#0a1530;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #d9dfe9;">
    <tr>
      <td style="padding:24px 28px;background:#00001c;color:#f2f4f8;">
        <div style="font-size:11px;letter-spacing:0.12em;color:#e2c174;text-transform:uppercase;">CHRIST (Deemed to be University), Pune Lavasa</div>
        <div style="margin-top:6px;font-size:20px;font-weight:700;">Centre for Artificial Intelligence</div>
      </td>
    </tr>
    <tr>
      <td style="padding:28px;font-size:15px;line-height:1.65;color:#0a1530;">
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td style="padding:18px 28px;background:#eef1f7;border-top:1px solid #d9dfe9;font-size:12px;color:#46516b;">
        Block 4, First Floor, Innovation Centre, CHRIST Pune Lavasa<br>
        Reply to: <a href="mailto:ai.lavasa@christuniversity.in" style="color:#2e6fb7;">ai.lavasa@christuniversity.in</a>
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
    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: {
        user: cfg.user,
        pass: cfg.pass,
      },
    });
    await transporter.sendMail({
      from: cfg.from,
      to: params.to,
      subject: params.subject,
      html: params.html,
      text: params.text,
    });
    return { status: "sent", message: "Email delivered." };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Email delivery failed.";
    return { status: "failed", message };
  }
}

export async function sendRegistrationConfirmationEmail(params: {
  to: string;
  fullName: string;
  registerNumber: string;
  program: string;
  preferredCommitteeName: string | null;
  referenceCode: string;
}): Promise<MailResult> {
  const committee = params.preferredCommitteeName || "Open to any committee";
  const subject = `CAI Lavasa Membership Registration Received (${params.referenceCode})`;
  const html = wrapEmailLayout(
    subject,
    `<p style="margin:0 0 14px;">Dear ${escapeHtml(params.fullName)},</p>
     <p style="margin:0 0 14px;">Thank you for registering your interest in joining the Centre for Artificial Intelligence at CHRIST (Deemed to be University), Pune Lavasa Campus.</p>
     <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="margin:18px 0;background:#f7f8fb;border:1px solid #d9dfe9;font-size:14px;">
       <tr><td style="color:#46516b;width:42%;">Reference ID</td><td><strong>${escapeHtml(params.referenceCode)}</strong></td></tr>
       <tr><td style="color:#46516b;">Register Number</td><td>${escapeHtml(params.registerNumber)}</td></tr>
       <tr><td style="color:#46516b;">Programme</td><td>${escapeHtml(params.program)}</td></tr>
       <tr><td style="color:#46516b;">Preferred Committee</td><td>${escapeHtml(committee)}</td></tr>
     </table>
     <p style="margin:0 0 14px;">Our core team will review applications and share committee onboarding and screening follow-ups from this address.</p>
     <p style="margin:0;">Warm regards,<br><strong>Centre for AI, CHRIST Pune Lavasa</strong></p>`
  );
  const text = [
    `Dear ${params.fullName},`,
    "",
    "Thank you for registering with the Centre for Artificial Intelligence, CHRIST Pune Lavasa.",
    `Reference ID: ${params.referenceCode}`,
    `Register Number: ${params.registerNumber}`,
    `Programme: ${params.program}`,
    `Preferred Committee: ${committee}`,
    "",
    "Our core team will reach out with committee onboarding details from ai.lavasa@christuniversity.in.",
  ].join("\n");

  return sendMail({ to: params.to, subject, html, text });
}

export async function sendNewsletterWelcomeEmail(to: string): Promise<MailResult> {
  const subject = "Subscribed to the Centre for AI Lavasa Newsletter";
  const html = wrapEmailLayout(
    subject,
    `<p style="margin:0 0 14px;">Hello,</p>
     <p style="margin:0 0 14px;">You are now subscribed to dispatches from the Centre for Artificial Intelligence at CHRIST (Deemed to be University), Pune Lavasa.</p>
     <p style="margin:0 0 14px;">You will receive new newsletter editions, workshop announcements, and field outreach highlights from Block 4 Innovation Centre.</p>
     <p style="margin:0;">Warm regards,<br><strong>Centre for AI, CHRIST Pune Lavasa</strong></p>`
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
    `<p style="margin:0 0 8px;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#866114;">${escapeHtml(params.issueLabel)}</p>
     <h1 style="margin:0 0 14px;font-size:22px;line-height:1.25;color:#0a1530;">${escapeHtml(params.title)}</h1>
     <p style="margin:0 0 20px;color:#46516b;">${escapeHtml(params.excerpt)}</p>
     <p style="margin:0;"><a href="${escapeHtml(params.issueUrl)}" style="display:inline-block;padding:12px 20px;background:#00001c;color:#f2f4f8;text-decoration:none;font-size:13px;font-weight:700;">Read full issue online</a></p>`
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
