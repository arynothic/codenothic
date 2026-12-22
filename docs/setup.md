# codenothic setup

A competitive programming platform with a seven-language Monaco workspace, an asynchronous gVisor-backed judge, a contest scoring engine, real-time standings, discussions, and administrative tools.

## Local setup

Install Node.js 24 LTS and Docker with the Compose plugin on Linux. Judge execution requires a Docker daemon configured with `runsc`. See [Judge operation](judge.md).

1. Copy `.env.example` to `.env`. Set an alphanumeric PostgreSQL password, a random `REALTIME_SECRET`, and a separate random `JUDGE_TOKEN`. The last two must be at least 32 bytes. Set `JUDGE_DOCKER_GID` to the group shown by `stat -c '%g' /var/run/docker.sock`.
2. Set up a Clerk development instance and add its keys to `.env`. [Clerk setup](#clerk-setup)
3. Build the toolchain image and start the services. Compose runs migrations and loads the practice catalog during startup.

```sh
docker build -f services/judge/Dockerfile.sandbox -t codenothic-sandbox:local services/judge
docker compose up --build -d
docker compose ps
```

Open [localhost:3000](http://localhost:3000). The practice catalog has 153 problems with 31 Easy, 99 Medium, and 23 Hard. Use a Clerk account to sign in, complete onboarding, and try **Two Sum**. Run `docker compose run --rm migrate npm run db:seed` to add the optional example contests, profiles, editorial, and queued sample submissions.

To build directly on the host, configure `DATABASE_URL`, `REDIS_URL`, and the service endpoints for local processes, then run `npm install`, `npm run db:deploy`, `npm run db:seed:catalog`, and `npm run dev`. Start `npm run worker`, `npm run gateway`, and `npm run judge` as separate processes where their infrastructure is available. The public Clerk and gateway variables are embedded at Next.js build time.

## Clerk setup

1. Create or select the `codenothic` application in the Clerk Dashboard. Select its **Development** instance and enable email authentication under **User & authentication**. [Clerk Dashboard](https://dashboard.clerk.com/) · [Sign-up and sign-in options](https://clerk.com/docs/guides/configure/auth-strategies/sign-up-sign-in-options)
2. Copy the `pk_test_…` and `sk_test_…` keys from **API keys**. Under **Domains**, copy the HTTPS **Frontend API URL** for that same instance. [API keys](https://clerk.com/docs/guides/development/clerk-environment-variables) · [Frontend API](https://clerk.com/docs/guides/how-clerk-works/overview#the-frontend-api)
3. Update these entries in the existing `.env` file in the repository root. Use the Clerk issuer with no trailing slash or path. Keep the secret key in the local environment file.

```dotenv
APP_ORIGIN=http://localhost:3000
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_publishable_key
CLERK_SECRET_KEY=sk_test_your_secret_key
CLERK_ISSUER=https://your-instance.clerk.accounts.dev
```

4. From the repository root, run `docker compose up --build -d web` to rebuild the app with the publishable key and start its dependencies. Open `http://localhost:3000/sign-up`, create a user, and complete onboarding. Use `localhost:3000` consistently because the server checks the browser origin against `APP_ORIGIN`.
5. To enable Google and GitHub, add each under **SSO connections → Add connection → For all users**. Development instances can use Clerk's shared OAuth credentials. [Google setup](https://clerk.com/docs/guides/configure/auth-strategies/social-connections/google) · [GitHub setup](https://clerk.com/docs/guides/configure/auth-strategies/social-connections/github)

First sign-in provisions the local user automatically. For webhook synchronization, use **Webhooks → Add Endpoint** with your public HTTPS app URL followed by `/api/v1/webhooks/clerk`. Subscribe to `user.created`, `user.updated`, and `user.deleted`. Save the endpoint's `whsec_…` signing secret as `CLERK_WEBHOOK_SIGNING_SECRET` in `.env`, then run `docker compose up -d web` to load it. Use a public HTTPS tunnel to test deliveries while the app runs on localhost. [Clerk webhook setup](https://clerk.com/docs/guides/development/webhooks/syncing)

## Docker build timeouts

If npm reports `ETIMEDOUT` during the Docker build, retry with plain output and npm HTTP logging. BuildKit keeps npm's download cache between attempts, so the next build can reuse packages already fetched by this Dockerfile. [Docker cache mounts](https://docs.docker.com/build/cache/optimize/#use-cache-mounts)

```sh
docker compose --progress plain build --build-arg NPM_LOGLEVEL=http migrate web && docker compose up -d web
```

If it times out again, check the timed-out URL in the build output. To test whether a Docker container can reach the npm registry, run `docker run --rm node:24-bookworm-slim npm ping --fetch-retries=0 --fetch-timeout=10000`.

## PostgreSQL connection errors

If the web logs show Prisma `P1001` or “Can't reach database server at postgres”, start the web service with its Compose dependencies using the images already built.

```sh
docker compose up -d --no-build web
docker compose ps -a postgres migrate redis web
```

PostgreSQL and Redis should be healthy and the migration service should have exited with code 0. If startup fails, inspect `docker compose logs --tail=60 postgres migrate`. Start web with its dependencies any time the database or Redis may be stopped.

## Reference

| Topic | Document |
| --- | --- |
| Services, request flows, data model, and deployment | [Architecture](architecture.md) |
| Catalog coverage, authoring, and database updates | [Practice catalog](catalog.md) |
| Versioned routes and event contracts | [API reference](api.md) |
| Sandbox and worker operations | [Judge](judge.md) |
| Reconnects, polling and notifications | [Realtime](realtime.md) |
| Scoring, settlement and rating | [Contests](contests.md) |
| Discussions, editorials and achievements | [Community](community.md) |
| Administrator roles and workbench | [Administration](admin.md) |
| Theme, layout and editor interaction | [Design system](design.md) |
| Test commands and validation status | [Verification](verification.md) |

## Checks

```sh
npm run typecheck
npm run lint
npm test
npm run test:integration
npm run build
```

Set up a running and seeded environment before invoking `npm run test:e2e`. See [verification](verification.md) for the required test identities and environment.
