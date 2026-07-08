import mongoose from "mongoose";

const USERNAME_RE = /^[a-z0-9_ ]{3,20}$/i;
const MIN_PASSWORD_LENGTH = 6;
const MAX_PASSWORD_LENGTH = 128;

export function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id) && String(new mongoose.Types.ObjectId(id)) === String(id);
}

export function validatePassword(password) {
  if (!password || typeof password !== "string") {
    return "Password is required";
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters`;
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `Password must be at most ${MAX_PASSWORD_LENGTH} characters`;
  }
  return null;
}

export function validateUsername(username) {
  if (!username || typeof username !== "string") {
    return "Username is required";
  }
  const trimmed = username.trim();
  if (!USERNAME_RE.test(trimmed)) {
    return "Username must be 3–20 characters (letters, numbers, spaces, underscores)";
  }
  return null;
}

export function normalizeEmail(email) {
  if (!email || typeof email !== "string") return "";
  return email.trim().toLowerCase();
}

export function isValidEmail(email) {
  return /^\S+@\S+\.\S+$/.test(email);
}

export function sanitizeString(value, maxLength = 5000) {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") return String(value).slice(0, maxLength);
  return value.trim().slice(0, maxLength);
}

export function isSafeHttpUrl(value) {
  if (!value || typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return value.startsWith("data:image/");
  }
}
