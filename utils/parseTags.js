export function parseTags(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map((t) => String(t).toLowerCase().trim()).filter(Boolean);
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parseTags(parsed);
  } catch {
    // comma-separated
  }
  return String(raw)
    .split(",")
    .map((t) => t.toLowerCase().trim())
    .filter(Boolean);
}
