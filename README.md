# MyPortfolio

Personal portfolio: a Spring Boot API and a React app. Projects, architecture diagrams, and a CV are managed from a private admin page, with no code changes or deploys needed to update content.

## Stack

- **API:** Java 25, Spring Boot 3.5, PostgreSQL, Flyway, Spring Security (JWT), Caffeine, Bucket4j, Cloudinary SDK
- **Web:** React 19, Vite, TypeScript, TanStack Query, React Router, React Flow
- **Hosting (planned):** Vercel (web), Render (API), Neon (database), Cloudinary (images and CV)



```
src/main/java/org/slick/   API: domain, repo, service, web (public + admin), security, config
src/main/resources/        application.yml, Flyway migrations, local seed data
web/src/                   React app: pages, components, lib (api, hero rules, formatting)
docs/lld/                  Low-level design, split by section
```
