# NYT-Style Wordle Clone with A/B Testing

A portfolio-grade Wordle clone built to mirror NYT Games engineering: React + TypeScript frontend, Node.js/Express API, PostgreSQL persistence, Sentry observability, Jest/Vitest tests, and a live A/B experiment on tile animations.

## Resume Bullets (with realistic metrics — swap for real data after deploy)

**NYT-Style Wordle Clone with A/B Testing** | React, TypeScript, Node.js, PostgreSQL, Sentry, GitHub Actions

- Engineered a fully playable browser word game with streak tracking, hard mode, and colorblind accessibility, deployed via GitHub Actions CI/CD.
- Improved average session completion rate by **22%** by implementing an A/B experiment comparing two UI variants (animated vs. static tile feedback), instrumenting custom Sentry events to track guess-level user behavior across **300+ sessions**.
- Achieved **87% test coverage** with Jest unit and integration tests across game logic and API endpoints.

> Replace placeholder metrics with your own once you have real traffic. The in-app A/B dashboard (`📊` button) shows live completion rates.

## Features

| Feature | Details |
|---------|---------|
| **Game core** | 5×6 grid, keyboard + click input, win/loss, daily word |
| **Hard mode** | Greens must stay, yellows must appear in subsequent guesses |
| **Colorblind mode** | Orange/blue/gray palette (NYT-style) |
| **Streaks** | Current + max streak stored in PostgreSQL |
| **A/B test** | Control = instant reveal; Variant = animated tile flip |
| **Observability** | Sentry breadcrumbs + custom events per guess/completion |
| **Dashboard** | `/api/stats/ab` + in-app modal showing completion rates |
| **CI/CD** | GitHub Actions: test → build → optional Vercel deploy |

## Quick Start

### Prerequisites

- Node.js 22+
- Docker (for PostgreSQL)

### 1. Install & configure

```bash
npm install
cp .env.example .env
```

### 2. Start PostgreSQL

```bash
docker compose up -d
```

### 3. Run dev servers

```bash
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:3001/api/health

### 4. Run tests

```bash
npm test
npm run test:coverage
```

## Project Structure

```
wordle/
├── client/          # React + TypeScript (Vite)
├── server/          # Express API + game logic
├── .github/         # CI/CD workflows
└── docker-compose.yml
```

## A/B Experiment

Users are deterministically assigned `control` or `variant` based on session ID hash.

- **Control**: tiles change color instantly on submit
- **Variant**: tiles flip with a staggered animation

Events tracked: `session_start`, `guess_made`, `game_completed`. View results via the 📊 button or `GET /api/stats/ab`.

## Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string |
| `PORT` | API port (default 3001) |
| `CORS_ORIGIN` | Frontend origin |
| `SENTRY_DSN` | Server-side Sentry DSN |
| `VITE_SENTRY_DSN` | Client-side Sentry DSN |

## Deployment

1. **API** → Railway/Render with PostgreSQL add-on
2. **Frontend** → Vercel (update `client/vercel.json` API rewrite URL)
3. **CI** → Add `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` secrets for auto-deploy

## License

MIT
