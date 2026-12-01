# users

Монорепозиторий сервиса управления пользователями с двухтокенной авторизацией (Access + Refresh).

```
users/
  front/   # React + Redux + Vite
  back/    # Fastify + Prisma + PostgreSQL
  docs/    # отчёт по лабораторным
```

## Стек

| Часть | Технологии |
|-------|------------|
| Front | React 19, Redux Toolkit, React Router, Vite, TypeScript |
| Back | Node.js, Fastify, Prisma, PostgreSQL, JWT (access) + opaque refresh, bcrypt, Zod |
| Infra | PostgreSQL 16, Adminer |

Код подтверждения: `111111`.

## Docker (фронт + бэк + Postgres + Adminer)

```bash
docker compose up --build -d
```

| Сервис | URL | Реквизиты |
|--------|-----|-----------|
| Фронт | http://localhost | — |
| API | http://localhost:3000 | — |
| Postgres | localhost:5432 | БД `users`, пользователь `users`, пароль `users` |
| Adminer | http://localhost:8090 | Система: `PostgreSQL`, Сервер: `postgres`, Пользователь: `users`, Пароль: `users`, БД: `users` |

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

Для Adminer при локальной разработке: `docker compose up -d postgres adminer`.

## Auth API (двухтокенная схема)

| Метод | Путь | Описание |
|-------|------|----------|
| POST | `/auth/register` | Регистрация |
| POST | `/auth/verify` | Подтверждение → `accessToken` + `refreshToken` |
| POST | `/auth/login` | Вход → `accessToken` + `refreshToken` |
| POST | `/auth/refresh` | Обмен refresh на новую пару (rotation) |
| POST | `/auth/logout` | Отзыв refresh-токена |
| GET | `/auth/me` | Текущий пользователь (Bearer access) |

Access JWT живёт **15 минут**, refresh — **7 дней** (храним только SHA-256 хеш в БД).
