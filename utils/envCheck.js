const REQUIRED_VARS = [
  "ACCESS_TOKEN_SECRET",
  "REFRESH_TOKEN_SECRET",
  "MONGO_URI",
];

const MIN_SECRET_LENGTH = 32;

export function validateEnv() {
  const missing = REQUIRED_VARS.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    console.error(`Missing required environment variables: ${missing.join(", ")}`);
    if (process.env.NODE_ENV === "production") {
      process.exit(1);
    }
  }

  for (const key of ["ACCESS_TOKEN_SECRET", "REFRESH_TOKEN_SECRET"]) {
    const value = process.env[key];
    if (value && value.length < MIN_SECRET_LENGTH) {
      console.warn(
        `Warning: ${key} should be at least ${MIN_SECRET_LENGTH} characters for production security.`
      );
    }
  }

  if (!process.env.GOOGLE_CLIENT_ID) {
    console.warn("Warning: GOOGLE_CLIENT_ID is not set — Google OAuth will fail.");
  }
}
