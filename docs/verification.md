# Verification

## Commands

- `npm run typecheck` regenerates Prisma Client and runs strict TypeScript.
- `npm run lint` runs ESLint.
- `npm test` validates scoring, rating, request contracts, seed fixtures, transitions, output comparison and gateway tickets.
- `npm run test:integration` applies the checked-in migration to an embedded PostgreSQL engine. Set `TEST_APP_URL` to also exercise the live API, and set `TEST_CLERK_TOKEN` to exercise authenticated registration and a real judge run.
- `npm run test:e2e` exercises the app in Playwright. Point `TEST_APP_URL` at a running seeded environment. Use `TEST_CLERK_EMAIL` and `TEST_CLERK_PASSWORD` for a previously onboarded Clerk test user. Use `TEST_SIGNUP_EMAIL`, `TEST_SIGNUP_PASSWORD`, and `TEST_SIGNUP_CODE` when testing a new Clerk account. Choose a fresh Clerk test email for each signup execution. `TEST_CONTEST_SLUG` overrides the default test contest.
- `npm run build` compiles the application entry points with Next.js.
- `docker compose config --quiet` validates service wiring when required environment values are set.

## Deployment acceptance

Run the judge flow on an isolated Linux host with `runsc` installed and a configured Clerk test app. Verify each language with a successful run, a mismatch, a runtime limit, and compilation diagnostics where applicable. Verify that private submission IDs cannot be read from another account, that output from hidden cases is absent, and that the client recovers after a gateway restart.

Run a short rated contest with two test accounts. Confirm time gating, penalties, final settlement, one rating history entry per participant, and both leaderboard and notification updates. Observe queue health, worker heartbeats and sandbox cleanup while testing.

The offline development workspace could apply the migration to an embedded PostgreSQL engine and run logic tests. The full deployment checks need a Docker daemon, gVisor, persistent services, Clerk credentials and browser access.

## Phase history

The checkout used to build the project had a read-only `.git` directory. Phase commits were stored in `.codenothic-history` with the project directory as their working tree. Inspect them with:

```sh
git --git-dir=.codenothic-history --work-tree=. log --oneline --reverse
```

The linked GitHub repository is not required for local development.

## Results from the implementation workspace

| Check | Result |
| --- | --- |
| Prisma schema validation and client generation | Passed |
| ESLint | Passed |
| Vitest unit suite | 12 passed |
| Embedded PostgreSQL migration | Passed |
| Docker Compose configuration and sandbox Python syntax | Passed |
| Next.js production compilation | Passed before adding Framer Motion and React Hook Form |
| Final clean build and browser flows | Pending dependency installation and a configured runtime |
| Live API integration | Three cases skipped because no running test stack was available |

The package registry and local server socket were unavailable in the implementation sandbox. The exact final dependency set could not be installed there, so generate the dependency lockfile and rerun the final build in an environment that can resolve the package registry. Live verdict and contest checks also require the configured Clerk, Redis, and gVisor services described above.
