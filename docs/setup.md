# codenothic setup

A competitive programming platform with a seven-language Monaco workspace, an asynchronous gVisor-backed judge, a contest scoring engine, real-time standings, discussions, and administrative tools.

## Local setup

Install Node.js 24 LTS and Docker with the Compose plugin on Linux. Judge execution requires a Docker daemon configured with `runsc`. See [Judge operation](judge.md).

1. Copy `.env.example` to `.env`. Set an alphanumeric PostgreSQL password, a random `REALTIME_SECRET`, and a separate random `JUDGE_TOKEN`. The last two must be at least 32 bytes. Set `JUDGE_DOCKER_GID` to the group shown by `stat -c '%g' /var/run/docker.sock`.
2. In Clerk, create an application with email sign-in and enable Google and GitHub under social connections. Set its publishable key, server secret, and HTTPS Frontend API URL in `.env`. For webhook synchronization, configure `POST /api/v1/webhooks/clerk` on your publicly reachable web endpoint and subscribe to `user.created`, `user.updated`, and `user.deleted`. Save the webhook signing secret. First sign-in also provisions the local user when a webhook has not arrived.
3. Build the toolchain image and start the services. Compose runs migrations and loads the practice catalog during startup.

```sh
docker build -f services/judge/Dockerfile.sandbox -t codenothic-sandbox:local services/judge
docker compose up --build -d
docker compose ps
```

Open [localhost:3000](http://localhost:3000). The practice catalog has 153 problems with 31 Easy, 99 Medium, and 23 Hard. Use a Clerk account to sign in, complete onboarding, and try **Two Sum**. Run `docker compose run --rm migrate npm run db:seed` to add the optional example contests, profiles, editorial, and queued sample submissions.

To build directly on the host, configure `DATABASE_URL`, `REDIS_URL`, and the service endpoints for local processes, then run `npm install`, `npm run db:deploy`, `npm run db:seed:catalog`, and `npm run dev`. Start `npm run worker`, `npm run gateway`, and `npm run judge` as separate processes where their infrastructure is available. The public Clerk and gateway variables are embedded at Next.js build time.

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
