# Loyalty Rewards

A full-stack loyalty program: customers add their shop receipts, earn points, and get discount coupons. Admins change the rules and redeem coupons at the till.

![CI](https://github.com/ahmedhegazydev/loyalty-rewards/actions/workflows/ci.yml/badge.svg)

## Features

- Register and log in (JWT, passwords hashed with bcrypt)
- Add a receipt → earn **1 point per 10 EGP**
- Every **100 points** turns into a **10% coupon** automatically
- The same receipt can never be used twice (UNIQUE constraint in PostgreSQL)
- Admin: list customers, change the rules, redeem a coupon once

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React 19, TypeScript, Redux Toolkit + RTK Query, React Router, Vite |
| Backend | Node.js, Express 5, TypeScript, Zod validation, JWT |
| Database | PostgreSQL 17, Prisma ORM + migrations |
| Testing | Jest + Supertest (API), Vitest (unit), Cypress (end-to-end) |
| DevOps | Docker, Docker Compose, GitHub Actions CI |
| Hosting (free tiers) | Vercel (web), Render (API), Neon (PostgreSQL) |

## Project structure

```
loyalty-rewards/
├── server/                 REST API
│   ├── prisma/             schema, migrations, seed
│   ├── src/
│   │   ├── routes/         auth, me, transactions, coupons, admin
│   │   ├── services/       loyalty rules (points, coupons, redeem)
│   │   ├── middleware/     JWT auth, admin guard, error handler
│   │   └── app.ts          Express app (used by the server and by tests)
│   └── tests/              Jest + Supertest against a real test database
├── client/                 React app
│   ├── src/store/          Redux store, auth slice, RTK Query API
│   ├── src/pages/          Login, Register, Dashboard, Admin
│   └── cypress/e2e/        browser tests
├── docker-compose.yml      PostgreSQL (+ the API) for local development
├── render.yaml             API deploy settings for Render
└── .github/workflows/ci.yml
```

## REST API

| Method | Path | Auth | Result |
|---|---|---|---|
| POST | `/api/auth/register` | – | 201 + token · 409 email taken · 400 invalid |
| POST | `/api/auth/login` | – | 200 + token · 401 wrong email or password |
| GET | `/api/me` | customer | points, rules, points to next coupon |
| GET | `/api/transactions` | customer | my receipts |
| POST | `/api/transactions` | customer | 201 points added (+ new coupons) · 409 receipt already used |
| GET | `/api/coupons` | customer | my coupons |
| GET | `/api/admin/users` | admin | all customers · 403 for customers |
| GET / PUT | `/api/admin/settings` | admin | read / change the rules |
| POST | `/api/admin/coupons/redeem` | admin | marks a coupon used · 409 already used |

## Run it locally

Needs Node 22 and Docker.

```bash
# 1. Database (PostgreSQL on port 5433, plus a loyalty_test database for tests)
docker compose up -d db

# 2. API on http://localhost:4000
cd server
cp .env.example .env
npm install
npx prisma migrate dev
npm run db:seed          # rules + admin@example.com / admin12345
npm run dev

# 3. Web app on http://localhost:5173 (new terminal)
cd client
cp .env.example .env
npm install
npm run dev
```

Or run the API in Docker too: `docker compose up -d --build`.

## Tests

```bash
cd server && npm test        # 15 API tests on the loyalty_test database
cd client && npm test        # unit tests
cd client && npm run cy:run  # end-to-end, with the API and web app running
```

GitHub Actions runs all three on every push to `main`.

## Deploy (all free)

1. **Neon:** create a project and copy the PostgreSQL connection string.
2. **Render:** New → Blueprint → this repo (uses `render.yaml`). Set `DATABASE_URL` to the Neon string and `CLIENT_ORIGIN` to the Vercel URL. Then seed once from your machine: `DATABASE_URL=<neon url> ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run db:seed`.
3. **Vercel:** import the repo, root directory `client`, and set `VITE_API_URL` to the Render URL.

The free Render service sleeps when idle, so the first request after a while takes about 30 seconds.
