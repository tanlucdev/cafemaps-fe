This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Google login

Frontend calls `GET /api-proxy/auth/oauth/google/start?returnUrl=/...`; `next.config.ts` rewrites `/api-proxy/*` to `API_URL`.

Local config:

```bash
API_URL=http://localhost:3001/api
NEXT_PUBLIC_API_URL=http://localhost:3001/api
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

Google OAuth Client config belongs to the backend. Add the frontend URL to allowed origins, and add the backend callback URL, usually `http://localhost:3001/api/auth/oauth/google/callback`, to authorized redirect URIs.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Cafe Maps Plus end-to-end tests

Use Node.js 22, Yarn, and `psql`, `pg_dump`, and `pg_restore` from the same PostgreSQL major version as the local server. Install dependencies in both worktrees and generate the backend Prisma client with `yarn prisma:generate`. The runner defaults to the sibling `be-cafe-detail-access` worktree. Set `CAFE_E2E_BACKEND_DIR` if it lives elsewhere.

Use a loopback PostgreSQL URL for a database with the current backend schema and at least 18 real, public cafés. The database role needs read access to the source and permission to create and drop its own databases. Supply the PostgreSQL username and password in the URL when required. Leave off connection query parameters.

```bash
yarn playwright install chromium
export CAFE_E2E_SOURCE_DATABASE_URL=postgresql://127.0.0.1/cafe_qr_copy_preview
yarn test:e2e
```

Each run restores a fresh `cafe_pass_e2e_<run_id>` database, clears old mock orders in that copy, then starts the API and a production Next.js build on separate local ports. The runner removes its database, temporary build, and processes on exit. Playwright drives the UI against the local API through `/api-proxy` and only completes orders marked as simulated.

To also run the two existing backend PostgreSQL integration tests, use a source on `127.0.0.1` with no active or paid real launch orders, then run `CAFE_E2E_RUN_POSTGRES=1 yarn test:e2e`. The payment integration test uses a local PayOS stand-in.

To run the mobile checkout flow with Playwright WebKit and the iPhone 13 profile, use the same database setting:

```bash
yarn playwright install webkit
CAFE_E2E_IPHONE=1 yarn test:e2e
```

This covers touch interaction, QR visibility, simulated payment, header layout, and access after reload. The Safari-to-banking-app handoff requires a physical iPhone.

Failed tests leave screenshots and `trace.zip` under `test-results/`. Run `yarn playwright show-report` or `yarn playwright show-trace path/to/trace.zip` to investigate. Verify a real payOS transaction separately in production before enabling `enforce`.
