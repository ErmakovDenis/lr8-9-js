# users

Монорепозиторий сервиса управления пользователями.

```
users/
  front/   # React + Redux + Vite
  back/    # Fastify + Prisma + PostgreSQL
```

## Стек

| Часть | Технологии |
|-------|------------|
| Front | React 19, Redux Toolkit, React Router, Vite, TypeScript |
| Back | Node.js, Fastify, Prisma, PostgreSQL, JWT, bcrypt, Zod |

Код подтверждения: `111111`.

## Docker (фронт + бэк + Postgres)

```bash
docker compose up --build -d
```

- фронт: http://localhost  
- API: http://localhost:3000  
- Postgres: localhost:5432  

Остановка:

```bash
docker compose down
```

## Локальная разработка без Docker-образов приложения

```bash
cp back/.env.example back/.env
cp front/.env.example front/.env
npm install
npm run db:up
npm run prisma:migrate
npm run dev:back    # :3000
npm run dev:front   # :5173
```

