function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing env: ${name}`);
  }
  return value;
}

const accessTokenTtl = process.env.ACCESS_TOKEN_TTL ?? "15m";
const refreshTokenDays = Number(process.env.REFRESH_TOKEN_DAYS ?? 7);

export const config = {
  port: Number(process.env.PORT ?? 3000),
  host: process.env.HOST ?? "0.0.0.0",
  databaseUrl: required("DATABASE_URL"),
  jwtSecret: required("JWT_SECRET", "dev-secret-change-me"),
  verificationCode: required("VERIFICATION_CODE", "111111"),
  corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:5173",
  accessTokenTtl,
  accessTokenTtlSeconds: 15 * 60,
  refreshTokenTtlMs: refreshTokenDays * 24 * 60 * 60 * 1000,
};
