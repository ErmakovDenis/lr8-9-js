import type { FastifyPluginAsync } from "fastify";
import { Prisma } from "@prisma/client";
import { config } from "../config.js";
import { hashPassword, verifyPassword } from "../lib/password.js";
import { prisma } from "../lib/prisma.js";
import {
  issueTokenPair,
  revokeAllUserRefreshTokens,
  revokeRefreshToken,
  rotateRefreshToken,
} from "../lib/tokens.js";
import { toPublicUser } from "../lib/userMapper.js";
import {
  loginBodySchema,
  logoutBodySchema,
  refreshBodySchema,
  registerBodySchema,
  verifyBodySchema,
} from "../schemas/auth.js";

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.post("/auth/register", async (request, reply) => {
    const parsed = registerBodySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: parsed.error.issues[0]?.message ?? "Некорректные данные",
      });
    }

    const body = parsed.data;

    try {
      const passwordHash = await hashPassword(body.password);
      const user = await prisma.user.create({
        data: {
          name: body.name,
          email: body.email,
          phone: body.phone,
          passwordHash,
          verificationChannel: body.verificationChannel,
          verified: false,
        },
      });

      const channelLabel =
        body.verificationChannel === "email" ? "почту" : "телефон";

      return reply.status(201).send({
        user: toPublicUser(user),
        message: `Код отправлен на ${channelLabel}. Для проверки используйте ${config.verificationCode}.`,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        const target = (error.meta?.target as string[] | undefined) ?? [];
        if (target.includes("email")) {
          return reply.status(409).send({ error: "Email уже зарегистрирован" });
        }
        if (target.includes("phone")) {
          return reply
            .status(409)
            .send({ error: "Телефон уже зарегистрирован" });
        }
        return reply.status(409).send({ error: "Пользователь уже существует" });
      }
      throw error;
    }
  });

  app.post("/auth/verify", async (request, reply) => {
    const parsed = verifyBodySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: parsed.error.issues[0]?.message ?? "Некорректные данные",
      });
    }

    const { email, code } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return reply.status(404).send({ error: "Пользователь не найден" });
    }
    if (user.verified) {
      return reply.status(400).send({ error: "Аккаунт уже подтверждён" });
    }
    if (code !== config.verificationCode) {
      return reply.status(400).send({ error: "Неверный код подтверждения" });
    }

    const verifiedUser = await prisma.user.update({
      where: { id: user.id },
      data: { verified: true },
    });

    const tokens = await issueTokenPair(reply, verifiedUser);

    return {
      ...tokens,
      user: toPublicUser(verifiedUser),
    };
  });

  app.post("/auth/login", async (request, reply) => {
    const parsed = loginBodySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: parsed.error.issues[0]?.message ?? "Некорректные данные",
      });
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return reply.status(401).send({ error: "Неверный email или пароль" });
    }

    if (!user.verified) {
      return reply.status(403).send({
        error: "Аккаунт не подтверждён. Пройдите подтверждение кода.",
        pendingUser: toPublicUser(user),
      });
    }

    const tokens = await issueTokenPair(reply, user);

    return {
      ...tokens,
      user: toPublicUser(user),
    };
  });

  app.post("/auth/refresh", async (request, reply) => {
    const parsed = refreshBodySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: parsed.error.issues[0]?.message ?? "Некорректные данные",
      });
    }

    const tokens = await rotateRefreshToken(reply, parsed.data.refreshToken);
    if (!tokens) {
      return reply
        .status(401)
        .send({ error: "Refresh token недействителен или истёк" });
    }

    return tokens;
  });

  app.post(
    "/auth/logout",
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const parsed = logoutBodySchema.safeParse(request.body ?? {});
      if (!parsed.success) {
        return reply.status(400).send({
          error: parsed.error.issues[0]?.message ?? "Некорректные данные",
        });
      }

      if (parsed.data.refreshToken) {
        await revokeRefreshToken(parsed.data.refreshToken);
      } else {
        await revokeAllUserRefreshTokens(request.user.sub);
      }

      return reply.status(204).send();
    },
  );

  app.get(
    "/auth/me",
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const user = await prisma.user.findUnique({
        where: { id: request.user.sub },
      });
      if (!user) {
        return reply.status(404).send({ error: "Пользователь не найден" });
      }
      return { user: toPublicUser(user) };
    },
  );
};
