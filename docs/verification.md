# Verification

## Commands

- `npm run typecheck` regenerates Prisma Client and runs strict TypeScript.
- `npm run lint` runs ESLint.
- `npm test` validates scoring, rating, request contracts, transitions, output comparison and gateway tickets. The catalog check verifies 153 unique entries, the difficulty split, and the public and hidden fixture requirements.
- `npm run test:integration` applies the checked-in migration to an embedded PostgreSQL engine. Set `TEST_APP_URL` to also exercise the live API, and set `TEST_CLERK_TOKEN` to exercise authenticated registration and a real judge run.
- `npm run test:e2e` exercises the app in Playwright. Point `TEST_APP_URL` at a running seeded environment. Use `TEST_CLERK_EMAIL` and `TEST_CLERK_PASSWORD` for a previously onboarded Clerk test user. Use `TEST_SIGNUP_EMAIL`, `TEST_SIGNUP_PASSWORD`, and `TEST_SIGNUP_CODE` when testing a new Clerk account. Choose a fresh Clerk test email for each signup execution. `TEST_CONTEST_SLUG` overrides the default test contest.
- `npm run build` compiles the application entry points with Next.js.
- `docker compose config --quiet` validates service wiring when required environment values are set.

## Deployment acceptance

Run the judge flow on an isolated Linux host with `runsc` installed and a configured Clerk test app. Verify each language with a successful run, a mismatch, a runtime limit, and compilation diagnostics where applicable. Verify that private submission IDs cannot be read from another account, that output from hidden cases is absent, and that the client recovers after a gateway restart.

Run a short rated contest with two test accounts. Confirm time gating, penalties, final settlement, one rating history entry per participant, and both leaderboard and notification updates. Observe queue health, worker heartbeats and sandbox cleanup while testing.

The offline development workspace could apply the migration to an embedded PostgreSQL engine and run logic tests. The full deployment checks need a Docker daemon, gVisor, persistent services, Clerk credentials and browser access.

## Phase history

The repository history includes a commit for each development phase. In a regular checkout, view that history with `git log --oneline --reverse`.

## Verification status

For the ink-and-paper redesign, ESLint, the 15 unit tests, stylesheet compilation, and server rendering of the example and progress widgets passed locally. The public Playwright test now covers stepping through and resetting Two Sum. Browser execution was blocked by the local sandbox. The production build and full type check were blocked by missing local packages and npm registry DNS resolution.

The navbar was checked with guest, member, and admin renders. The Playwright specs cover the active Problems link, mobile visibility, and keyboard access to Bookmarks through More.

The public browser check waits for Monaco to mount before focusing the workspace divider. It then presses ArrowRight once and checks that the new width survives a reload. On the frontend refresh run, all 16 executed live integration checks passed and the browser check failed at the divider.

Both Verify jobs passed for `e582490`. The run covered the production build, public catalog browser flow, all seven sandbox toolchains, the Go executable handoff at a 64 MiB case limit, live private verdict delivery, and a rated contest settlement. The project owner confirmed the run. [GitHub checks](https://github.com/arynothic/codenothic/commit/e582490/checks)

The authenticated browser flow is the remaining deployment acceptance check. Start a seeded stack using [Local setup](setup.md) and configure a Clerk test app. In the browser, sign up, finish onboarding, open Two Sum, run a custom test, and submit. Confirm the verdict appears without refreshing. Follow the same flow with a Go solution, then register for an upcoming contest and check standings.

For the automated version, install the test dependencies and browser. Put the dedicated test account settings from the commands section in your local `.env`, then load it when launching Playwright.

```sh
npm install
npx playwright install chromium
node --env-file=.env node_modules/@playwright/test/cli.js test
```

The implementation workspace has no Clerk test credentials or Docker daemon access. Run the authenticated checks on the host that runs the seeded stack or point `TEST_APP_URL` at a configured staging deployment.

## CI

The [Verify workflow](../.github/workflows/verify.yml) runs a clean install, TypeScript, lint, unit and integration checks, and a production build. A separate job installs gVisor on a GitHub-hosted Linux runner, starts PostgreSQL and Redis, builds the sandbox image, and executes the live judge suite. It also starts the web app, checks the public API including published counts and final pages for each difficulty filter, and uses Playwright to browse, filter and open the seeded catalog. Service credentials are ephemeral. The workflow uses the standard GitHub Actions service container and Node setup conventions. [GitHub service container documentation](https://docs.github.com/en/actions/tutorials/use-containerized-services/use-docker-service-containers)

The live suite runs all seven toolchains, checks compilation and runtime errors and deadlines, and exercises a real submission from the SQL outbox through BullMQ, gVisor, and a private gateway socket. It verifies that a second signed-in gateway identity receives no event for the owner's submission and cannot read the saved verdict. Hidden case output is checked in the persisted result. It registers two members for a rated event and verifies standings and settlement. It also checks concurrent identity provisioning and stale callback replay in PostgreSQL. The workflow does not provision a Clerk tenant. Run the Playwright registration and browser flow separately with a configured Clerk test application.

To run the live suite with services already running, set `TEST_JUDGE_STACK=1`, `TEST_GATEWAY_URL`, `APP_ORIGIN`, the environment credentials from `.env.example`, and run:

```sh
npm run test:integration -- tests/integration/judge-live.test.ts
```

Use a freshly migrated and seeded test database. The workflow installs the runtime from the signed gVisor package repository. [gVisor installation guide](https://gvisor.dev/docs/user_guide/install/)

Framer Motion 12.23.24 uses the `activeAnimations` export from Motion DOM. An npm override keeps its Motion DOM and Motion Utils dependencies at their compatible release versions. Later Motion DOM 12.x releases satisfy Framer Motion's original version range while omitting that export, so the override also applies to clean CI installs. [Published dependency versions](https://central.sonatype.com/artifact/org.mvnpm/framer-motion/12.23.24) · [Upstream compatibility report](https://github.com/resend/react-email/issues/3599)

The live judge suite checks the Go compile-and-run path at both the standard case budget and a 64 MiB case limit. It also sends a Go solution through the durable worker queue to verify that one compiled artifact can be reused across public and hidden cases.
