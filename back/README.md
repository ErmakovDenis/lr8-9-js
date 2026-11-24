# back

Fastify + Prisma + PostgreSQL API для фронта.

Из корня монорепо:

```bash
npm run db:up
npm run prisma:migrate
npm run dev:back
```

Или локально из `back/`:

```bash
npm run db:up
npx prisma migrate dev
npm run dev
```

API: `http://localhost:3000`  
Postgres: `localhost:5432`
