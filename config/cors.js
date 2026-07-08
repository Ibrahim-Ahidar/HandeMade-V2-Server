const DEFAULT_ORIGINS = [
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://localhost:3000",
  "http://127.0.0.1:3000",
];

function buildWhitelist() {
  const origins = new Set(DEFAULT_ORIGINS);
  if (process.env.CLIENT_URL) {
    origins.add(process.env.CLIENT_URL.replace(/\/$/, ""));
  }
  return [...origins];
}

const whiteList = buildWhitelist();
const isProduction = process.env.NODE_ENV === "production";

export const corsOptions = {
  origin(origin, callback) {
    if (!origin) {
      if (isProduction) {
        return callback(new Error("Not allowed by CORS"));
      }
      return callback(null, true);
    }

    if (whiteList.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  maxAge: 86400,
};
