# Boundless Hub

Internal management platform I built for Boundless Tech. Handles attendance tracking, social media scheduling, file storage (Google Drive), and team admin stuff - all in one place.

## Tech Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS, TanStack Query, Zustand
- **Backend:** NestJS 11, Prisma 6, PostgreSQL
- **Worker:** BullMQ + Redis (handles social publishing, emails, token refresh)
- **Monorepo:** pnpm workspaces + Turborepo

## What it does

- **Attendance** - Create sessions, generate a public tablet link for people to sign in. QR code support.
- **Social Media** - Schedule and publish posts to Facebook, Instagram, TikTok. Queue-based with BullMQ workers.
- **Storage** - Browse, upload, download files from the company Google Drive via service account integration. Image grid with preview lightbox.
- **Audit Log** - Tracks every action across the platform. Filterable by module, user, date range.
- **Team Management** - RBAC with Admin/Staff roles and per-module access control (Attendance, Socials, Storage, Audit).
- **Notifications** - Internal notification system for the team.

## Project Structure

```
boundless-hub/
├── apps/
│   ├── api/          # NestJS backend
│   ├── web/          # React frontend
│   └── worker/       # BullMQ job processors
├── packages/
│   └── shared/       # Zod schemas, enums, constants
├── docker-compose.yml
├── turbo.json
└── pnpm-workspace.yaml
```

## Getting Started

You'll need Docker, Node 20+, and pnpm installed.

**1. Start the databases:**

```bash
docker compose up -d postgres redis
```

**2. Install dependencies:**

```bash
pnpm install
```

**3. Push the schema and seed the database:**

```bash
pnpm db:push
pnpm db:seed
```

This creates 3 default admin users (Knowledge, Lesego, Zakes) with the password `BoundlessAdmin@2024`.

**4. Run everything:**

```bash
pnpm dev
```

- Frontend: http://localhost:5173
- API: http://localhost:3000
- Swagger docs: http://localhost:3000/api/docs

## Environment

Copy `.env.example` to `.env` - the defaults work for local dev out of the box. For Google Drive storage, add your service account credentials through the Settings page in the app.

## Notes

- The social media module has a mock adapter for local dev (`ENABLE_MOCK_SOCIAL_APIS=true` in .env). Posts get "published" without hitting real APIs.
- NestJS runs in CommonJS mode because of `emitDecoratorMetadata`.
- Auth uses JWT access tokens + HttpOnly refresh token cookies with rotation.
- The public attendance page at `/attendance/register/:id` doesn't require login — it's meant for a shared tablet.
