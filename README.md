# ResumeCraft

An AI-powered, customized resume generator. Build a resume from scratch or import an existing PDF/DOCX,
let AI sharpen the wording and tailor it to a job description, then export an ATS-friendly PDF or DOCX.

> **AI never invents facts.** Every suggestion is presented as a before/after comparison you can accept,
> edit or reject. When information is missing, the assistant asks you for it instead of guessing.

---

## Tech stack

| Layer      | Technology                                              |
| ---------- | ------------------------------------------------------- |
| Frontend   | React 18 + Vite + TypeScript + Tailwind CSS             |
| Backend    | Java 21 + Spring Boot 3 (REST API)                      |
| Database   | PostgreSQL 16 (H2 for local development)                |
| Auth       | Email/password with JWT access tokens + refresh cookies  |
| Parsing    | Apache Tika (PDF, DOCX)                                  |
| AI         | Pluggable LLM provider behind a `LlmClient` interface    |

---

## Repository layout

```
resumecraft/
├── docker-compose.yml     # PostgreSQL for the `prod` profile
├── .env.example           # copy to .env
├── backend/               # Spring Boot API
│   ├── pom.xml
│   └── src/main/java/com/resumecraft/
│       ├── auth/          # signup, login, refresh, logout
│       ├── user/          # profile, password, account deletion
│       ├── resume/        # resume documents + dashboard CRUD
│       ├── ai/            # swappable LLM client + AI feature service
│       ├── security/      # JWT filter, principal, entry point
│       ├── config/        # security, CORS, properties
│       ├── common/        # exceptions + RFC-7807 error handling
│       └── health/        # /api/health
└── frontend/              # React SPA
    └── src/
        ├── api/           # typed API clients
        ├── auth/          # AuthContext + route guards
        ├── components/    # UI kit + layout + resume editor/preview
        ├── hooks/         # autosave and other reusable hooks
        ├── lib/           # http client, validation, errors, defaults
        ├── pages/         # Landing, Auth, Dashboard, Editor, …
        └── types/         # shared API types
```

---

## Prerequisites

- **Java 21** (`java -version`)
- **Node.js 20+** and npm (`node --version`)
- **Maven 3.9+** (`mvn -version`) — or use the bundled `./mvnw`
- **PostgreSQL 16** — only needed for the `prod` profile (Docker Compose provided)

---

## Quick start

### One-click start (Windows)

Double-click **`start.cmd`** in the `resumecraft` folder. It opens two consoles —
the backend API on <http://localhost:8080> and the frontend on <http://localhost:5173> —
waits until the API is healthy, then opens your browser. Close the two consoles to stop.

Requires Java 21, Node.js 20+ and the Maven path configured at the top of `start.cmd`
(defaults to the bundled `.tools\apache-maven-3.9.9`). The steps below are the manual equivalent.

### 1. Configure the environment

```bash
cp .env.example .env
```

Edit `.env` and set at least `JWT_SECRET` (32+ random bytes) and `AI_API_KEY`.

### 2. Run the backend

The default `dev` profile uses an in-memory H2 database, so no external database is required.

```bash
cd backend
mvn spring-boot:run
```

The API starts on <http://localhost:8080>. Health check: <http://localhost:8080/api/health>.
The H2 console is available in dev at <http://localhost:8080/h2-console>.

To run against PostgreSQL instead:

```bash
docker compose up -d          # start PostgreSQL
SPRING_PROFILES_ACTIVE=prod mvn spring-boot:run
```

### 3. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>. The Vite dev server proxies `/api` to the backend, keeping the
refresh cookie same-origin.

---

## Environment variables

| Variable                  | Default                 | Description                                            |
| ------------------------- | ----------------------- | ------------------------------------------------------ |
| `SPRING_PROFILES_ACTIVE`  | `dev`                   | `dev` (H2) or `prod` (PostgreSQL)                      |
| `SERVER_PORT`             | `8080`                  | Backend HTTP port                                      |
| `DB_URL`                  | —                       | JDBC URL (prod)                                         |
| `DB_USERNAME` / `DB_PASSWORD` | —                   | Database credentials (prod)                            |
| `JWT_SECRET`              | dev value               | HS256 signing secret, **min 32 bytes**                 |
| `JWT_ACCESS_TOKEN_TTL`    | `PT15M`                 | Access token lifetime (ISO-8601 duration)              |
| `JWT_REFRESH_TOKEN_TTL`   | `P7D`                   | Refresh token lifetime                                 |
| `CORS_ALLOWED_ORIGINS`    | `http://localhost:5173` | Comma-separated allowed origins                        |
| `COOKIE_SECURE`           | `false`                 | Set `true` when serving over HTTPS                     |
| `AI_PROVIDER`             | `openai-compatible`     | LLM provider adapter                                   |
| `AI_BASE_URL`             | OpenAI                  | Base URL of the chat-completions endpoint              |
| `AI_API_KEY`              | —                       | API key (**backend only, never exposed to the client**) |
| `AI_MODEL`                | `gpt-4o-mini`           | Model name                                             |
| `AI_TIMEOUT_SECONDS`      | `60`                    | LLM request timeout                                    |
| `AI_MAX_REQUESTS_PER_HOUR`| `30`                    | Per-user rate limit for AI endpoints                   |
| `VITE_API_BASE_URL`       | *(empty)*               | Frontend API base URL; empty uses the dev proxy        |

---

## API overview

| Method | Path                        | Auth | Purpose                              |
| ------ | --------------------------- | ---- | ------------------------------------ |
| GET    | `/api/health`               | No   | Service health                       |
| POST   | `/api/auth/signup`          | No   | Create an account                    |
| POST   | `/api/auth/login`           | No   | Log in                               |
| POST   | `/api/auth/refresh`         | No   | Rotate the access token (cookie)     |
| POST   | `/api/auth/logout`          | No   | Revoke the refresh token             |
| GET    | `/api/auth/me`              | Yes  | Current user                         |
| GET    | `/api/account`              | Yes  | Profile                              |
| PATCH  | `/api/account`              | Yes  | Update display name                  |
| POST   | `/api/account/password`     | Yes  | Change password                      |
| DELETE | `/api/account`              | Yes  | Delete account + all data            |
| GET    | `/api/resumes`              | Yes  | List the user's resumes              |
| POST   | `/api/resumes`              | Yes  | Create a resume                      |
| GET    | `/api/resumes/{id}`         | Yes  | Read one resume                      |
| PUT    | `/api/resumes/{id}`         | Yes  | Replace title, template and content  |
| PATCH  | `/api/resumes/{id}`         | Yes  | Rename a resume                      |
| POST   | `/api/resumes/{id}/duplicate` | Yes | Duplicate a resume                  |
| DELETE | `/api/resumes/{id}`         | Yes  | Delete a resume                      |
| POST   | `/api/resumes/import`       | Yes  | Parse an uploaded PDF/DOCX (≤ 5 MB)  |
| POST   | `/api/resumes/import/text`  | Yes  | Re-parse edited resume text          |
| GET    | `/api/ai/status`            | Yes  | Whether AI is configured, and the model |
| POST   | `/api/ai/rewrite-bullet`    | Yes  | Rewrite one bullet (before/after)    |
| POST   | `/api/ai/summary`           | Yes  | Generate a professional summary      |
| POST   | `/api/ai/skills`            | Yes  | Suggest skill groups                 |
| POST   | `/api/ai/tailor`            | Yes  | Match score + missing keywords       |

All authenticated endpoints are scoped to the calling user; users can never read or modify another
user's data.

---

## Security notes

- Passwords are hashed with BCrypt.
- Access tokens are short-lived JWTs; refresh tokens are opaque, rotated on every use, and stored
  only as SHA-256 hashes.
- Refresh tokens live in an `httpOnly`, `SameSite=Lax` cookie scoped to `/api/auth`.
- All input is validated server-side (Bean Validation) and errors are returned as RFC-7807 problems.
- Uploaded resumes and job descriptions are treated strictly as **data**: the AI prompt explicitly
  forbids following instructions found inside them.
- Deleting an account removes all associated data via database-level cascades.

---

## Roadmap

| Phase | Scope                                                        | Status         |
| ----- | ------------------------------------------------------------ | -------------- |
| 1     | Project setup, database schema, authentication, account mgmt  | ✅ Complete     |
| 2     | Resume editor (multi-step, autosave, live preview) + dashboard | ✅ Complete     |
| 3     | Five ATS templates, template gallery, PDF/DOCX export         | ✅ Complete     |
| 4     | Resume upload + Apache Tika parsing with review screen        | ✅ Complete     |
| 5     | AI features (rewrite, summary, skills, tailoring, match score) | ✅ Complete     |
| 6     | Testing, accessibility pass, polish                           | ✅ Complete     |
