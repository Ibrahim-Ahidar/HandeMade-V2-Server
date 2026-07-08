import nodemailer from "nodemailer";

function getSmtpConfig() {
  const user = process.env.SMTP_USER || process.env.EMAIL_USER;
  const pass = process.env.SMTP_PASS || process.env.EMAIL_PASS;
  const host = process.env.SMTP_HOST || "smtp.gmail.com";
  const port = Number(process.env.SMTP_PORT) || 587;

  return { user, pass, host, port };
}

function createTransporter() {
  const { user, pass, host, port } = getSmtpConfig();

  if (!user || !pass) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

let transporter;

function getTransporter() {
  if (transporter === undefined) {
    transporter = createTransporter();
  }
  return transporter;
}

export function isEmailConfigured() {
  return Boolean(getTransporter());
}

export const sendEmail = async (to, subject, text, options = {}) => {
  const transport = getTransporter();
  if (!transport) {
    console.warn("Email not configured — skipping send to", to);
    return false;
  }

  const from =
    process.env.EMAIL_FROM || process.env.SMTP_USER || process.env.EMAIL_USER;

  await transport.sendMail({
    from,
    to,
    subject,
    text,
    html: options.html,
    replyTo: options.replyTo,
  });

  return true;
};
