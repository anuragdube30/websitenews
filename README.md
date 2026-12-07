# TELLY SHINE ENTERTAINMENT

> *Your Daily Dose of Entertainment.*

A full-stack Indian Television, Behind The Scenes (BTS), Upcoming Episodes, Celebrity Interviews, and Bollywood entertainment news publishing platform built with **React**, **Vite**, **TypeScript**, **Tailwind CSS**, **Express**, **Prisma ORM**, **PostgreSQL**, and **Cloudinary**.

Designed & Developed by **ANURAG DUBEY**.

---

## Architecture Overview

- **Frontend (`src/`)**: React 19 + Vite + TypeScript + Tailwind CSS v4 + TipTap Rich Text Editor.
- **Backend (`server/` & `api/index.ts`)**: Express API server with Prisma ORM, PostgreSQL, HTTP-only JWT (`jose`) session cookies, CSRF double-submit protection, sliding-window rate limiting, and `isomorphic-dompurify` HTML sanitization.
- **Media Storage**: Cloudinary SDK v2 (`CLOUDINARY_*`) with magic-byte file verification.
- **SEO**: Dynamic `<title>`, Open Graph & Twitter/X metadata, `NewsArticle` & `BreadcrumbList` JSON-LD, `/sitemap.xml`, `/robots.txt`, and `/rss.xml`.

---

## Local Development Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

Required variables:
- `DATABASE_URL` — PostgreSQL connection string
- `JWT_SECRET` — Minimum 32-character random secret (e.g., `openssl rand -hex 32`)
- `ADMIN_SETUP_TOKEN` — One-time token used for initial administrator setup

Optional external integrations:
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — Required for media uploads in `/admin/media`
- `YOUTUBE_API_KEY`, `YOUTUBE_CHANNEL_ID` — Enables automatic video sync from `@TellyShineofficial456`

### 3. Database Migration & Seeding

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

### 4. Provision the First Administrator

Run the interactive setup script (or set `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` in `.env` first):

```bash
npm run setup:admin
```

Alternatively, if zero admins exist in the database and `ADMIN_SETUP_TOKEN` is set, navigate to `/admin/login` and complete the one-time setup form.

### 5. Run Locally

```bash
npm run dev
```

- Vite Frontend: `http://localhost:5173`
- Express API: `http://localhost:3001`

---

## Verification & Quality Commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

---

## Deploying to Vercel (Production)

1. Provision a managed PostgreSQL database (Neon, Railway, RDS, or Vercel Postgres) with connection pooling enabled.
2. Push this repository to GitHub/GitLab and import it into Vercel (ensure `.env` is never committed — `.gitignore` excludes it).
3. Configure these production environment variables in Vercel Project Settings (use your real production domain, never `localhost`):
   - `DATABASE_URL`
   - `JWT_SECRET` (minimum 32-character random secret)
   - `ADMIN_SETUP_TOKEN` (one-time setup token; rotate/remove after provisioning the first admin)
   - `APP_URL` and `VITE_APP_URL` (e.g. `https://www.tellyshine.com`)
   - `CORS_ORIGIN` (comma-separated allowed production origins)
   - `NODE_ENV=production`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_UPLOAD_FOLDER`
   - Optional: `YOUTUBE_API_KEY`, `YOUTUBE_CHANNEL_HANDLE`, `YOUTUBE_CHANNEL_ID`
4. Run non-destructive production migrations against your production `DATABASE_URL`:
   ```bash
   npx prisma migrate deploy
   npm run db:seed
   npm run setup:admin
   ```
5. `vercel.json` builds the Vite frontend (`dist/`), routes `/api/*`, `/sitemap.xml`, `/robots.txt`, and `/rss.xml` to the serverless Express handler (`api/index.ts`), and enforces `X-Robots-Tag: noindex` headers on `/admin/*` and `/api/*`.

---

## Backup & Rollback Guidance

- **Pre-migration backup:** Always snapshot your PostgreSQL database (`pg_dump` or Neon branch/point-in-time restore) before running `npx prisma migrate deploy`.
- **Safe migrations:** Never run `prisma migrate reset` or `prisma db push --force-reset` against production.
- **Rollback:** Roll back the Vercel deployment to the previous immutable build if needed, and restore from your Neon branch/snapshot if a schema change must be reverted.
