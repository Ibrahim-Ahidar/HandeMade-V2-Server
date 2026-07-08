const DEFAULT_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
];

const PRODUCTION_ORIGINS = [
  "https://hande-made-v2.vercel.app",
  "https://hande-made-v2-2b54uov5f-ibrahim-ahidars-projects.vercel.app",
];

/** Vercel preview URLs for this project (hande-made-v2-*.vercel.app). */
const VERCEL_PREVIEW_ORIGIN = /^https:\/\/hande-made-v2[\w-]*\.vercel\.app$/;

function normalizeOrigin(url) {
  return url.replace(/\/$/, "");
}

function buildWhitelist() {
  const origins = new Set(DEFAULT_ORIGINS.map(normalizeOrigin));

  if (process.env.NODE_ENV === "production") {
    PRODUCTION_ORIGINS.forEach((origin) => origins.add(normalizeOrigin(origin)));
  }

  if (process.env.CLIENT_URL) {
    process.env.CLIENT_URL.split(",").forEach((url) => {
      const trimmed = normalizeOrigin(url.trim());
      if (trimmed) origins.add(trimmed);
    });
  }

  return [...origins];
}

const whiteList = buildWhitelist();
const isProduction = process.env.NODE_ENV === "production";

function isOriginAllowed(origin) {
  if (whiteList.includes(origin)) return true;
  if (isProduction && VERCEL_PREVIEW_ORIGIN.test(origin)) return true;
  return false;
}

export const corsOptions = {
  origin(origin, callback) {
    if (!origin) {
      if (isProduction) {
        return callback(new Error("Not allowed by CORS"));
      }
      return callback(null, true);
    }

    if (isOriginAllowed(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  maxAge: 86400,
};
