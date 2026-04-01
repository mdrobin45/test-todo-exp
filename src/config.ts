import "dotenv/config";

export function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value) throw new Error(`Missing required environment variable: ${key}`);
  return value;
}

function optionalEnv(key: string, defaultValue: string): string {
  return process.env[key] ?? defaultValue;
}

export const config = {
  app: {
    port: parseInt(optionalEnv("PORT", "3000"), 10),
    env: optionalEnv("NODE_ENV", "development"),
    logLevel: optionalEnv("LOG_LEVEL", "info"),
  },
  db: {
    url: optionalEnv("DATABASE_URL", ""),
  },
  auth: {
    jwtSecret: optionalEnv("JWT_SECRET", "dev-secret-change-in-production"),
    jwtExpiresIn: optionalEnv("JWT_EXPIRES_IN", "7d"),
    refreshTokenExpiresIn: optionalEnv("REFRESH_TOKEN_EXPIRES_IN", "30d"),
  },
  cors: {
    origins: optionalEnv("CORS_ORIGINS", "http://localhost:3000").split(","),
  },
} as const;

export type Config = typeof config;
