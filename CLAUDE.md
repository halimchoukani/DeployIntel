# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Common Commands

- **Backend build**: `mvn clean package` (creates JAR in `target/`)
- **Backend run**: `mvn spring-boot:run` or `java -jar target/deployintel-0.0.1-SNAPSHOT.jar`
- **Backend tests**: `mvn test`
- **Frontend dev**: `npm run dev` (starts Next.js dev server at http://localhost:3000)
- **Frontend build**: `npm run build` (produces optimized static files)
- **Frontend start**: `npm run start` (serves built app)
- **Frontend lint**: `npm run lint`
- **Docker compose**: `docker-compose up` (starts backend, database, and admin services)
- **Docker compose down**: `docker-compose down`

## Architecture Overview

- **Backend**: Spring Boot 4.1.1 (Java 17), layered REST API (Controller → Service → Repository), JPA with Hibernate, Flyway for PostgreSQL migrations, Spring Security with JWT (jjwt), Actuator endpoints.
- **Frontend**: Next.js 16.3 (React 19, TypeScript), pages and layouts in `app/`, Tailwind CSS, React Query for data fetching, `next-themes` for light/dark mode, API consumption at `/api`.
- **Database**: PostgreSQL 15, managed via Docker compose, migrations handled by Flyway.
- **Docker**: Multi‑service setup (`docker-compose.yml`) with separate Dockerfiles for backend (Maven build) and frontend (Node build).

## Project Structure

- **Backend (`deployintel_backend`)**:
  - `src/main/java/com/example/deployintel/...` – source code (entities, controllers, services, config).
  - `src/test/java/com/example/deployintel/...` – unit and integration tests.
  - `pom.xml` – Maven dependencies (Spring Boot, JPA, Flyway, PostgreSQL, Security, JWT, Testcontainers, etc.).
  - `Dockerfile` – multi‑stage build producing the runnable JAR.

- **Frontend (`deployintel_frontend`)**:
  - `app/` – Next.js pages and layout components (auth, dashboard, projects, settings).
  - `components/` – reusable UI components.
  - `lib/` – utility functions.
  - `public/` – static assets.
  - `next.config.ts`, `tsconfig.json` – Next.js and TypeScript configuration.
  - `package.json` – npm scripts and dependencies (React, Next.js, Tailwind, etc.).
  - `Dockerfile` – multi‑stage Node build.

- **Infrastructure (`docker-compose.yml`)**:
  - Defines services: `app` (backend), `db` (PostgreSQL), `admin`.
  - Environment variables for DB connection and Spring profiles.
  - Volume `pgdata` persists database files.

## Key Files to Explore

- **Backend**: `DeployintelApplication.java`, `UserController.java`, `SecurityConfig.java`, `FlywayConfig.java`, `pom.xml`.
- **Frontend**: `page.tsx`, `layout.tsx`, `next.config.ts`, `tailwind.config.js`, `postcss.config.mjs`.
- **Configuration**: `.env` (frontend), `.env.example`, `.env` (backend), `compose.yml`.

## Testing

- **Backend**: `mvn test` executes unit and integration tests; surefire reports are generated in `target/surefire-reports`.
- **Frontend**: No dedicated test script in `package.json`; consider adding `npm test` if Jest configuration is present.

## Development Workflow

1. **Backend**: Edit Java files under `src/main/java`, then run `mvn spring-boot:run` for hot reload.
2. **Frontend**: Edit files in `app/` and use `npm run dev` for instant feedback.
3. **Docker**: Use `docker-compose up` to test the full stack locally; changes in code require rebuilding images (`docker-compose up --build`).

## Important Notes

- Keep Java 17 and Node ≥18 versions consistent across all environments.
- Synchronize environment variables between `.env` files and Docker compose.
- Follow the existing package naming (`com.example.deployintel` for backend, `deployintel_frontend` for frontend).
- When adding new API endpoints or pages, update both backend controller and corresponding frontend route.

## Left Side of Architecture (Actors & CI/CD)

- **Developer**: Implements features, writes code, creates and runs deployments, initiates analyses, fixes bugs, and validates test results. Works closely with the backend and frontend to ensure functional correctness.

- **DevOps Engineer**: Configures the CI/CD pipeline, manages Docker containers, monitors build and deployment processes, ensures environment consistency, and automates testing and release workflows.

- **Security Analyst**: Reviews security findings, validates security scans, defines and updates risk rules, and ensures compliance with security policies. Works with the Risk Engine to adjust risk scores based on security evidence.

- **CI/CD Pipeline**: Defined in `docker-compose.yml` and GitHub Actions. The pipeline builds the backend (Maven) and frontend (Node), runs unit and integration tests, performs security scans (SAST/SCA), calculates the Risk Score, triggers AI analysis, and finally decides between ALLOW, BLOCK, or MANUAL_REVIEW before deployment.