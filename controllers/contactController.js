import { sendEmail, isEmailConfigured } from "../utils/sendEmail.js";
import { asyncHandler } from "../middlewares/errorHandler.js";
import { ok } from "../utils/apiResponse.js";
import { normalizeEmail, isValidEmail, sanitizeString } from "../utils/validators.js";

const DEFAULT_CONTACT_TO = "handemade.support@gmail.com";

export const submitContact = asyncHandler(async (req, res) => {
  const name = sanitizeString(req.body.name, 120);
  const email = normalizeEmail(req.body.email);
  const subject = sanitizeString(req.body.subject, 200);
  const message = sanitizeString(req.body.message, 5000);

  if (!name) {
    const err = new Error("Name is required");
    err.status = 400;
    throw err;
  }
  if (!isValidEmail(email)) {
    const err = new Error("A valid email is required");
    err.status = 400;
    throw err;
  }
  if (!subject) {
    const err = new Error("Subject is required");
    err.status = 400;
    throw err;
  }
  if (!message || message.length < 10) {
    const err = new Error("Message must be at least 10 characters");
    err.status = 400;
    throw err;
  }

  if (!isEmailConfigured()) {
    const err = new Error(
      "Contact form is temporarily unavailable. Email the team directly at handmade.support@gmail.com"
    );
    err.status = 503;
    throw err;
  }

  const to = process.env.CONTACT_TO || DEFAULT_CONTACT_TO;
  const mailSubject = `[HandeMade Contact] ${subject}`;
  const text = [
    "New message from the HandeMade contact form",
    "",
    `Name: ${name}`,
    `Email: ${email}`,
    `Subject: ${subject}`,
    "",
    message,
    "",
    "---",
    "Reply directly to this sender using the reply-to address.",
  ].join("\n");

  const html = `
    <h2>New HandeMade contact message</h2>
    <p><strong>Name:</strong> ${name}</p>
    <p><strong>Email:</strong> <a href="mailto:${email}">${email}</a></p>
    <p><strong>Subject:</strong> ${subject}</p>
    <hr />
    <p style="white-space:pre-wrap">${message.replace(/</g, "&lt;")}</p>
  `;

  await sendEmail(to, mailSubject, text, { replyTo: email, html });

  ok(res, { message: "Message sent successfully" });
});
