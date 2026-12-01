import Fastify from "fastify";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import type { FastifyReply, FastifyRequest } from "fastify";
import { config } from "./config.js";
import { authRoutes } from "./routes/auth.js";
import { userRoutes } from "./routes/users.js";
import "./plugins/auth.js";

export async function buildApp() {
  const app = Fastify({
    logger: true,
  });

  await app.register(cors, {
    origin: config.corsOrigin,
    credentials: true,
    methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Authorization", "Content-Type"],
  });

  await app.register(jwt, {
    secret: config.jwtSecret,
    sign: {
      expiresIn: config.accessTokenTtl,
    },
  });

  app.decorate(
    "authenticate",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        await request.jwtVerify();
      } catch {
        return reply.status(401).send({ error: "Нужна авторизация" });
      }
    },
  );

  await app.register(authRoutes);
  await app.register(userRoutes);

  app.get("/health", async () => ({ ok: true }));

  return app;
}
