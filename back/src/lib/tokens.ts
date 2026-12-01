import { createHash, randomBytes } from "node:crypto";
import type { FastifyReply } from "fastify";
import { config } from "../config.js";
import { prisma } from "./prisma.js";

export type TokenPair = {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
};

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function issueTokenPair(
  reply: FastifyReply,
  user: { id: string; email: string },
): Promise<TokenPair> {
  const accessToken = await reply.jwtSign(
    { sub: user.id, email: user.email },
    { expiresIn: config.accessTokenTtl },
  );

  const refreshToken = randomBytes(48).toString("base64url");
  const expiresAt = new Date(Date.now() + config.refreshTokenTtlMs);

  await prisma.refreshToken.create({
    data: {
      tokenHash: hashToken(refreshToken),
      userId: user.id,
      expiresAt,
    },
  });

  return {
    accessToken,
    refreshToken,
    expiresIn: config.accessTokenTtlSeconds,
  };
}

export async function rotateRefreshToken(
  reply: FastifyReply,
  rawRefreshToken: string,
): Promise<TokenPair | null> {
  const tokenHash = hashToken(rawRefreshToken);
  const existing = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!existing || existing.revokedAt || existing.expiresAt <= new Date()) {
    if (existing && !existing.revokedAt) {
      await prisma.refreshToken.update({
        where: { id: existing.id },
        data: { revokedAt: new Date() },
      });
    }
    return null;
  }

  await prisma.refreshToken.update({
    where: { id: existing.id },
    data: { revokedAt: new Date() },
  });

  return issueTokenPair(reply, {
    id: existing.user.id,
    email: existing.user.email,
  });
}

export async function revokeRefreshToken(rawRefreshToken: string): Promise<void> {
  const tokenHash = hashToken(rawRefreshToken);
  await prisma.refreshToken.updateMany({
    where: { tokenHash, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function revokeAllUserRefreshTokens(userId: string): Promise<void> {
  await prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}
