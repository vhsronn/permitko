import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

// PK-20: sends email through any SMTP server set in the environment
// (for example Gmail with an app password, or Resend). With no SMTP_HOST the
// app still works and only shows notifications in the app.
export function emailConfigured() {
  return Boolean(process.env.SMTP_HOST);
}

let transport: Transporter | null = null;

function getTransport() {
  if (!transport) {
    const port = Number(process.env.SMTP_PORT || 587);
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 8000,
    });
  }
  return transport;
}

export async function sendEmail(message: { to: string; subject: string; text: string; html: string }) {
  await getTransport().sendMail({
    from: process.env.EMAIL_FROM || "PermitKo <no-reply@permitko.local>",
    ...message,
  });
}
