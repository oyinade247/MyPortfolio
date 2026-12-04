# MyPortfolio

Personal portfolio: a Spring Boot API and a React app. Projects, architecture diagrams, and a CV are managed from a private admin page, with no code changes or deploys needed to update content.

Design docs: [`docs/lld/`](docs/lld/README.md). Start with [00 — Decisions](docs/lld/00-decisions-summary.md) and [12 — Design System](docs/lld/12-design-system.md).

## Stack

- **API:** Java 25, Spring Boot 3.5, PostgreSQL, Flyway, Spring Security (JWT), Caffeine, Bucket4j, Cloudinary SDK
- **Web:** React 19, Vite, TypeScript, TanStack Query, React Router, React Flow
- **Hosting (planned):** Vercel (web), Render (API), Neon (database), Cloudinary (images and CV)

## Run locally

Requirements: Java 25, Docker, Node 20+.

```bash
# 1. Database (Postgres on host port 5434)
docker compose up -d db

# 2. Dummy local config (never use these values in production)
cp .env.example .env.local

# 3. API on http://localhost:8090
set -a; . ./.env.local; set +a
PORT=8090 ./mvnw spring-boot:run

# 4. Web on http://localhost:5180
cd web
cp .env.example .env.local
npm install
npm run dev -- --port 5180 --strictPort
```

- Public site: http://localhost:5180
- Admin: http://localhost:5180/admin/login, with `admin@example.com` / `local-admin-pass` (dummy)

Local mode uses the image stub: you paste image and PDF URLs instead of uploading to Cloudinary. See [11 — Local Development](docs/lld/11-local-development.md).

## Run full stack with Docker

To build and run the database, Spring Boot API, and Nginx-served React frontend together:

```bash
cp .env.docker.example .env
# Edit .env: set POSTGRES_PASSWORD, ADMIN_EMAIL, ADMIN_PASSWORD_HASH, JWT_SECRET (and Cloudinary keys if using MEDIA_PROVIDER=cloudinary)
docker compose up -d --build
```

- App (web + `/api/*` proxy): http://localhost:8080 (or `WEB_PORT` in `.env`)
- Health check: http://localhost:8080/actuator/health

## Tests

```bash
./mvnw test          # API integration tests (needs Docker for Testcontainers)
cd web && npm run build
```

## Layout

```
src/main/java/org/slick/   API: domain, repo, service, web (public + admin), security, config
src/main/resources/        application.yml, Flyway migrations, local seed data
web/src/                   React app: pages, components, lib (api, hero rules, formatting)
docs/lld/                  Low-level design, split by section
```
