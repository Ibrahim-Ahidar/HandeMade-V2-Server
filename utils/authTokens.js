import jwt from "jsonwebtoken";
import crypto from "crypto";

export const ACCESS_TOKEN_EXPIRY = process.env.ACCESS_TOKEN_EXPIRY || "15m";
export const REFRESH_TOKEN_EXPIRY = process.env.REFRESH_TOKEN_EXPIRY || "7d";
export const REFRESH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
/** Accept the previous refresh token briefly after rotation (parallel / rapid reload). */
export const REFRESH_TOKEN_GRACE_MS = 30 * 1000;

const refreshLocks = new Map();

export function hashRefreshToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function signAccessToken(user) {
  return jwt.sign(
    { id: user._id, email: user.email },
    process.env.ACCESS_TOKEN_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRY }
  );
}

export function signRefreshToken(user) {
  return jwt.sign(
    { id: user._id },
    process.env.REFRESH_TOKEN_SECRET,
    { expiresIn: REFRESH_TOKEN_EXPIRY }
  );
}

function refreshCookieOptions() {
  const isProduction = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    sameSite: isProduction ? "none" : "lax",
    secure: isProduction,
    path: "/",
  };
}

export function setRefreshCookie(res, refreshToken) {
  res.cookie("jwt", refreshToken, {
    ...refreshCookieOptions(),
    maxAge: REFRESH_COOKIE_MAX_AGE,
  });
}

export function clearRefreshCookie(res) {
  res.clearCookie("jwt", refreshCookieOptions());
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, process.env.REFRESH_TOKEN_SECRET);
}

/**
 * Find user by current or grace-period previous refresh token hash.
 * @returns {{ user: import("mongoose").Document, isGrace: boolean } | null}
 */
export async function findUserByRefreshToken(User, rawToken) {
  const hashed = hashRefreshToken(rawToken);

  const current = await User.findOne({ refreshToken: hashed }).exec();
  if (current) return { user: current, isGrace: false };

  const graceCutoff = new Date(Date.now() - REFRESH_TOKEN_GRACE_MS);
  const grace = await User.findOne({
    previousRefreshToken: hashed,
    previousRefreshTokenAt: { $gte: graceCutoff },
  }).exec();
  if (grace) return { user: grace, isGrace: true };

  return null;
}

/** Serialize refresh per user so overlapping requests don't invalidate each other. */
export async function withRefreshLock(userId, fn) {
  const key = String(userId);

  while (refreshLocks.has(key)) {
    await refreshLocks.get(key);
  }

  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });
  refreshLocks.set(key, gate);

  try {
    return await fn();
  } finally {
    refreshLocks.delete(key);
    release();
  }
}

export async function persistRefreshToken(User, userId, refreshToken, oldRawToken = null) {
  const hashed = hashRefreshToken(refreshToken);
  const update = {
    refreshToken: hashed,
    previousRefreshToken: oldRawToken ? hashRefreshToken(oldRawToken) : "",
    previousRefreshTokenAt: oldRawToken ? new Date() : null,
  };
  await User.updateOne({ _id: userId }, { $set: update });
  return refreshToken;
}

export async function clearStoredRefreshTokens(User, userId) {
  await User.updateOne(
    { _id: userId },
    {
      $set: {
        refreshToken: "",
        previousRefreshToken: "",
        previousRefreshTokenAt: null,
      },
    }
  );
}

export function sanitizeUser(user) {
  const obj = user?.toObject ? user.toObject() : { ...user };
  delete obj.password;
  delete obj.refreshToken;
  delete obj.previousRefreshToken;
  delete obj.previousRefreshTokenAt;
  if (obj._id) obj.id = String(obj._id);
  return obj;
}

export function sendAuthResponse(res, status, user, accessToken) {
  return res.status(status).json({
    token: accessToken,
    accessToken,
    user: sanitizeUser(user),
  });
}
