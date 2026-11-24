import { config } from "./config.js";
import { buildApp } from "./app.js";
import { prisma } from "./lib/prisma.js";

async function main() {
  const app = await buildApp();

  try {
    await prisma.$connect();
    await app.listen({ port: config.port, host: config.host });
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

void main();
