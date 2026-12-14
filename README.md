# CLAIMBACK

**Financial Recovery Intelligence** — a SaaS workspace for screening accounts-payable data for possible invoice anomalies.

## Current baseline

- Application baseline: **0.6.2** (copied from the live Railway deployment on 2026-12-14).
- Runtime: Bun.
- Database: PostgreSQL via Bun SQL.
- CSV parsing and anomaly screening run in the browser.
- Saving an analysis requires an authenticated user and explicit confirmation.
- A detected finding is a screening signal, not proof of an overpayment or recoverable debt.

## Run locally

Requirements: Bun 1.2+ and a PostgreSQL database.

1. Copy `.env.example` to `.env`.
2. Set `DATABASE_URL` to a PostgreSQL connection string.
3. Start the application:

```bash
bun run src/index.ts
```

The app listens on `PORT` (default `3000`). Open `http://localhost:3000`.

## Checks

```bash
bun run check
```

## Deployment

The included Dockerfile runs the app as a standalone Bun HTTP server. Configure `DATABASE_URL` and `PORT` as Railway service variables. Do not commit credentials or production data.

**Important:** this repository is a source-control baseline only. It has not been connected to Railway or deployed. Keep the existing Railway production deployment unchanged until the container build, database connectivity, TLS configuration, and authenticated workflows have been tested in a separate environment.

## Security and operational follow-ups

- Configure and test PostgreSQL backups and restoration.
- Verify database TLS with certificate validation; the copied 0.6.2 source uses the existing Railway private-network configuration and has not been hardened here.
- Add automated tests for CSV parsing, anomaly detection, data validation, auth/session handling, and per-user data isolation.
- Add email verification, password reset, organization roles, and audit logging before broader commercial release.
- Never use real customer financial data in test fixtures.
