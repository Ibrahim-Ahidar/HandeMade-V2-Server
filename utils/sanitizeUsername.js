const USERNAME_REGEX = /^[a-z0-9_ ]{3,20}$/;

export function sanitizeUsername(raw, email) {
  let username = String(raw || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_ ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!username || username.length < 3) {
    const prefix = String(email || "user")
      .split("@")[0]
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, "_")
      .slice(0, 16);
    username = prefix.length >= 3 ? prefix : `user_${prefix}`;
  }

  if (username.length > 20) {
    username = username.slice(0, 20).trim();
  }

  if (!USERNAME_REGEX.test(username)) {
    username = `user_${Date.now().toString(36).slice(-8)}`;
  }

  return username;
}

export async function uniqueUsername(base, User) {
  let candidate = sanitizeUsername(base);
  let suffix = 0;

  while (await User.findOne({ username: candidate }).lean()) {
    suffix += 1;
    const root = candidate.slice(0, Math.max(3, 16 - String(suffix).length));
    candidate = `${root}${suffix}`;
  }

  return candidate;
}
