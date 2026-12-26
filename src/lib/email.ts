import nodemailer from 'nodemailer';

interface SendPasswordResetEmailParams {
  to: string;
  userName: string;
  resetUrl: string;
}

function getFromInfo(): { name: string; email: string; formatted: string } {
  const raw =
    process.env.EMAIL_FROM?.trim() ||
    process.env.SMTP_FROM?.trim() ||
    process.env.SMTP_USER?.trim() ||
    '';

  const match = raw.match(/^(.*)<([^>]+)>$/);
  if (match) {
    const name = match[1].trim().replace(/^["']|["']$/g, '') || 'PeerRank';
    const email = match[2].trim();
    return { name, email, formatted: `${name} <${email}>` };
  }

  return {
    name: 'PeerRank',
    email: raw,
    formatted: raw ? `PeerRank <${raw}>` : '',
  };
}

export function isBrevoApiConfigured(): boolean {
  const { email } = getFromInfo();
  return Boolean(process.env.BREVO_API_KEY && email);
}

export function isSmtpConfigured(): boolean {
  return Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
}

export function isEmailConfigured(): boolean {
  return isBrevoApiConfigured() || isSmtpConfigured();
}

function buildResetEmailContent({
  userName,
  resetUrl,
}: {
  userName: string;
  resetUrl: string;
}): { subject: string; text: string; html: string } {
  const subject = 'Reset your PeerRank password';

  const text = [
    `Hi ${userName},`,
    '',
    'We received a request to reset your PeerRank password.',
    'Open the link below to set a new password (expires in 1 hour):',
    '',
    resetUrl,
    '',
    "If you didn't request this, you can safely ignore this email.",
  ].join('\n');

  const html = `
<!doctype html>
<html lang="en">
  <body style="margin:0;padding:32px 16px;background-color:#09090d;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#f4f4f8;">
    <table width="100%" cellpadding="0" cellspacing="0" role="presentation">
      <tr>
        <td align="center">
          <table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="max-width:480px;background-color:#13131c;border:1px solid #262636;border-radius:20px;overflow:hidden;">
            <tr>
              <td style="padding:32px 28px 20px;text-align:center;">
                <div style="display:inline-block;padding:8px 14px;border-radius:999px;background-color:rgba(245,158,11,0.14);color:#fcd34d;font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;">
                  PeerRank Security
                </div>
                <h1 style="margin:16px 0 8px;font-size:26px;font-weight:700;color:#fafafa;line-height:1.2;">
                  Reset your password
                </h1>
                <p style="margin:0;font-size:14px;color:#a1a1aa;line-height:1.6;">
                  Hi <strong style="color:#f4f4f8;">${escapeHtml(userName)}</strong>, tap the button below to choose a new password for your PeerRank account.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:8px 28px 24px;text-align:center;">
                <a href="${escapeHtml(resetUrl)}" style="display:inline-block;padding:13px 28px;background-color:#f59e0b;color:#09090d;font-weight:700;font-size:14px;text-decoration:none;border-radius:12px;">
                  Reset Password
                </a>
                <p style="margin:18px 0 0;font-size:12px;color:#71717a;">
                  This link expires in <strong style="color:#d4d4d8;">1 hour</strong> and can only be used once.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 28px 26px;border-top:1px solid #222230;background-color:#0f0f17;">
                <p style="margin:0 0 6px;font-size:11px;color:#71717a;">
                  If the button doesn&apos;t work, paste this link into your browser:
                </p>
                <p style="margin:0;font-size:11px;word-break:break-all;color:#fcd34d;">
                  <a href="${escapeHtml(resetUrl)}" style="color:#fcd34d;text-decoration:underline;">${escapeHtml(resetUrl)}</a>
                </p>
                <p style="margin:14px 0 0;font-size:11px;color:#52525b;">
                  Didn&apos;t request a password reset? You can safely ignore this email.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
  `.trim();

  return { subject, text, html };
}

export async function sendPasswordResetEmail({
  to,
  userName,
  resetUrl,
}: SendPasswordResetEmailParams): Promise<{
  sent: boolean;
  mode: 'brevo-api' | 'smtp' | 'dev-log';
}> {
  const { subject, text, html } = buildResetEmailContent({ userName, resetUrl });

  // 1. Preferred: Brevo Transactional Email REST API (fastest on Vercel serverless)
  if (isBrevoApiConfigured()) {
    const sender = getFromInfo();
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        accept: 'application/json',
        'content-type': 'application/json',
        'api-key': process.env.BREVO_API_KEY!,
      },
      body: JSON.stringify({
        sender: { name: sender.name, email: sender.email },
        to: [{ email: to, name: userName }],
        subject,
        htmlContent: html,
        textContent: text,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Brevo API error (${response.status}): ${errorText}`);
    }

    return { sent: true, mode: 'brevo-api' };
  }

  // 2. Fallback: SMTP Relay (defaults to Brevo SMTP smtp-relay.brevo.com:587)
  if (isSmtpConfigured()) {
    const host = process.env.SMTP_HOST || 'smtp-relay.brevo.com';
    const port = parseInt(process.env.SMTP_PORT || '587', 10);
    const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === 'true' : port === 465;
    const sender = getFromInfo();

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.sendMail({
      from: sender.formatted || process.env.SMTP_USER,
      to,
      subject,
      text,
      html,
    });

    return { sent: true, mode: 'smtp' };
  }

  // 3. Local dev fallback when no credentials are configured yet
  if (process.env.NODE_ENV !== 'production') {
    console.warn(
      `[PeerRank Email] BREVO_API_KEY / SMTP not configured. Reset link for ${userName} (${to}):\n${resetUrl}`
    );
    return { sent: true, mode: 'dev-log' };
  }

  throw new Error(
    'Email service is not configured (set BREVO_API_KEY + EMAIL_FROM, or SMTP_USER + SMTP_PASS).'
  );
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
