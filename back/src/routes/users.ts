import type { FastifyPluginAsync } from "fastify";
import { Prisma } from "@prisma/client";
import { hashPassword, verifyPassword } from "../lib/password.js";
import { prisma } from "../lib/prisma.js";
import { toPublicUser } from "../lib/userMapper.js";
import { passwordBodySchema, profileBodySchema } from "../schemas/auth.js";

export const userRoutes: FastifyPluginAsync = async (app) => {
  app.patch(
    "/users/me",
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const parsed = profileBodySchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({
          error: parsed.error.issues[0]?.message ?? "Некорректные данные",
        });
      }

      const body = parsed.data;

      try {
        const user = await prisma.user.update({
          where: { id: request.user.sub },
          data: {
            name: body.name,
            email: body.email,
            phone: body.phone,
          },
        });
        return { user: toPublicUser(user) };
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === "P2002"
        ) {
          const target = (error.meta?.target as string[] | undefined) ?? [];
          if (target.includes("email")) {
            return reply.status(409).send({ error: "Email уже занят" });
          }
          if (target.includes("phone")) {
            return reply.status(409).send({ error: "Телефон уже занят" });
          }
          return reply.status(409).send({ error: "Конфликт данных" });
        }
        throw error;
      }
    },
  );

  app.post(
    "/users/me/password",
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const parsed = passwordBodySchema.safeParse(request.body);
      if (!parsed.success) {
        return reply.status(400).send({
          error: parsed.error.issues[0]?.message ?? "Некорректные данные",
        });
      }

      const { currentPassword, newPassword } = parsed.data;
      const user = await prisma.user.findUnique({
        where: { id: request.user.sub },
      });
      if (!user) {
        return reply.status(404).send({ error: "Пользователь не найден" });
      }

      const ok = await verifyPassword(currentPassword, user.passwordHash);
      if (!ok) {
        return reply.status(400).send({ error: "Текущий пароль неверен" });
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: await hashPassword(newPassword) },
      });

      return { message: "Пароль обновлён" };
    },
  );
};
