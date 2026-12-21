# codenothic architecture

Next.js serves the product and versioned JSON API. PostgreSQL owns identity, problems, runs, verdicts, contests, rankings, notifications and an event outbox. Redis handles queue delivery, rate limits, worker health, cached rankings and transient event transport. The gateway and judge worker are independently deployable processes.

```mermaid
flowchart LR
  Browser --> Web[Next.js]
  Browser <-->|Socket.IO| Gateway
  Clerk -->|Signed webhooks| Web
  Web --> Postgres[(PostgreSQL)]
  Web --> Redis[(Redis)]
  Dispatcher --> Postgres
  Dispatcher -->|BullMQ jobs| Redis
  Redis --> Worker[Judge worker]
  Worker -->|Private HTTPS| Judge[Execution service]
  Judge -->|Fixed runtime and image| Sandbox[gVisor sandbox]
  Worker -->|Verdict and outbox transaction| Postgres
  Redis -->|Pub/Sub| Gateway
```

## Ownership and consistency

- Clerk is the identity provider. Server-side session verification and an internal user mapping determine ownership and roles. Signed callbacks reconcile account updates. The initial request can provision a user before its callback arrives.
- Submissions and judge work are written in one SQL transaction. A dispatcher relays database outbox entries into BullMQ using deterministic IDs. A job can be retried safely. The verdict, case summaries and downstream event are committed together.
- Judge tests and execution limits are attached to immutable problem revisions at submission time. Contest problems pin a revision before the contest begins. Private input and expected output stay on the worker side. Even output emitted by a submission against a hidden case is suppressed in APIs and events.
- Compose seeds the practice catalog after migrations. The seed inserts published problem definitions by slug, so revisions used by previous submissions and contests stay available. [Practice catalog](catalog.md)
- Contest score calculation runs server-side from persisted verdicts. PostgreSQL persists standings and rating history. Redis ranking caches are rebuilt from SQL and can be flushed.
- The execution service accepts bounded source and input from the authenticated worker. It holds no app, Clerk, database or Redis credentials. Its Docker daemon lives on a dedicated Linux judge host. Every evaluation requests gVisor explicitly and fails closed if the runtime is unavailable. Production requires network isolation between the host and application stores.
- The UI uses neutral surfaces, indigo for the primary action, green for success, and amber and rose for challenge difficulty. System light and dark preferences are supported. Interactive components use shared spacing, typography, focus and reduced motion conventions.

## Database relationships

```mermaid
erDiagram
    User ||--|| UserProfile : owns
    User ||--|| UserStatistics : owns
    User ||--o{ UserActivity : records
    User ||--o{ UserAchievement : earns
    Achievement ||--o{ UserAchievement : defines
    User ||--o{ RatingHistory : has
    User ||--o{ Bookmark : saves
    User ||--o{ Submission : creates
    User ||--o{ Notification : receives
    Problem ||--o{ ProblemRevision : versions
    Problem ||--o{ ProblemTopic : tagged
    Topic ||--o{ ProblemTopic : maps
    Problem ||--o{ Bookmark : saved
    ProblemRevision ||--o{ ProblemTestCase : contains
    ProblemRevision ||--o{ Submission : judges
    Submission ||--o{ SubmissionTestResult : contains
    Contest ||--o{ ContestProblem : contains
    ProblemRevision ||--o{ ContestProblem : pins
    Contest ||--o{ ContestParticipant : enrolls
    User ||--o{ ContestParticipant : registers
    ContestParticipant ||--o{ ContestSubmission : enters
    ContestProblem ||--o{ ContestSubmission : receives
    Submission ||--o| ContestSubmission : qualifies
    ContestParticipant ||--o| ContestStanding : ranks
    Problem ||--o{ Discussion : concerns
    Discussion ||--o{ DiscussionComment : contains
    Discussion ||--o{ DiscussionLike : receives
    Problem ||--o{ Editorial : explains
```

## Repository

| Path | Responsibility |
| --- | --- |
| `src/app` | Server pages, route handlers, layouts |
| `src/components` | UI primitives, navigation, visualizations, interactive workspaces |
| `src/features` | Domain validation and database services |
| `src/lib` | Authentication, SQL, Redis, API and event helpers |
| `src/config` | Product and language conventions |
| `workers` | Outbox dispatch, judge and contest processing |
| `services/judge` | Private sandbox execution boundary |
| `services/websocket` | Authenticated, stateless event relay |
| `prisma` | Schema, migrations and seed corpus |
| `tests` | Unit, integration and browser tests |

## Phases and verification

1. Foundation. Validate dependency installation, Prisma generation, migration and theme shell.
2. Catalog. Exercise listing, details, onboarding, dashboard, profile and bookmark persistence.
3. Workspace. Exercise editor, language templates, source validation and request creation.
4. Judge. Test execution through BullMQ and the dedicated runtime, all verdicts and hidden-case redaction.
5. Realtime. Test token verification, reconnect resynchronization, offline polling and notification delivery.
6. Contests. Test registration, time boundaries, scoring, ranking and one-time rating settlement.
7. Community. Test Markdown, ownership, discussion interactions and achievement persistence.
8. Admin. Test role restrictions, revision creation, hidden cases and moderation.
9. Delivery. Run TypeScript, lint, unit, integration, browser, build and Compose validation. Document commands and environment-dependent checks.

## Service boundaries

| Service | Owns | Needs access to |
| --- | --- | --- |
| Web | Public catalog, server-rendered pages, Clerk sessions, authorization, JSON API | PostgreSQL, Redis, Clerk |
| Worker | Outbox delivery, BullMQ consumption, comparison, verdict and practice-stat transactions, contest scheduling | PostgreSQL, Redis, private judge endpoint |
| Judge authority | Runtime lifecycle, execution limits, compiler and process capture | Dedicated Docker daemon with gVisor |
| Gateway | Ticket verification and user-room routing | Redis Pub/Sub |
| PostgreSQL | Problem revisions, queue outbox, ownership, statistics, scores, notifications and rating history | Application and worker clients |
| Redis | BullMQ state, Pub/Sub, health, rate limits and ranking caches | Web, worker and gateway clients |

The Next.js application uses App Router server components for data-heavy pages. The browser hydrates controls that need local state, such as the editor, profiles, the command palette and the live tables. Zod validates API payloads and search filters. Domain modules own queries and writes, and route handlers translate outcomes into the shared response envelope. PostgreSQL connection pools are process-local, with explicit limits for sizing aggregate connections across replicas.

## Identity flow

1. Clerk establishes the browser session using the configured sign-in strategies.
2. The server verifies the RS256 session against the configured Clerk issuer and checks the authorized party and session claims. The session's subject identifies the local user.
3. If the local row is absent, the server fetches that verified subject from Clerk's backend and transactionally provisions its profile and statistics. Webhooks independently reconcile account lifecycle changes with authenticated requests.
4. The database role and resource ownership govern privileged changes. Profile settings never grant roles. Suspension and Clerk deletion disable the local identity. Initial profile setup routes through onboarding.

Clerk identity creation uses a unique insert in the same transaction as profile and statistics initialization. A first session request and a webhook retry can provision the same identity concurrently. Synchronization compares the identity's update timestamp before applying profile changes. Clerk continues to supply avatar updates after onboarding.

## Submission flow

```mermaid
sequenceDiagram
  participant Browser
  participant Web
  participant SQL as PostgreSQL
  participant Queue as Redis and BullMQ
  participant Worker
  participant Judge as gVisor judge
  participant Socket as Gateway
  Browser->>Web: Submit source and client idempotency key
  Web->>Web: Verify identity, limits and contest eligibility
  Web->>SQL: Write submission and outbox in one transaction
  Web-->>Browser: 202 with submission ID
  Worker->>SQL: Claim outbox entry
  Worker->>Queue: Add job using submission ID
  Queue->>Worker: Deliver job
  Worker->>SQL: Load pinned revision and private cases
  Worker->>Judge: Compile and execute within limits
  Judge-->>Worker: Captured process result and metrics
  Worker->>SQL: Write verdict, redacted case data, stats and events
  Worker->>Queue: Publish committed events
  Queue->>Socket: Deliver event envelope
  Socket-->>Browser: Publish to the owning user room
  Browser->>Web: Fetch authoritative status snapshot
```

A stale acknowledgement can be retried with the same submission key. A worker restart can resume unfinished work because terminal updates are version-checked. Case evaluation uses a fresh sandbox per case. Go compiles in a separate sandbox using a dedicated build budget. The worker passes the bounded executable in memory to fresh case sandboxes. Other compiled languages rebuild inside each case container. A runner image change should be canaried separately from a web release.

## Contest and leaderboard flow

Contest problems pin a problem revision while the event is editable. The submission transaction checks registration and the current schedule under a contest lock. The worker scores persisted contest submissions, writes standings and emits ranking updates. The settlement transaction waits for pending submissions, serializes rating updates, and writes rating history and the finalized timestamp. The full scoring formulas are in [Contests](contests.md).

Ranking reads use PostgreSQL when the Redis sorted-set snapshot is cold. Scoring and accepted-solve events invalidate cached rankings. Rankings use public profile visibility, with an explicit expiry on cache entries.

## Deployment and failure modes

Deploy the web, gateway and workers independently behind TLS. The gateway requires WebSocket upgrades. Configure PostgreSQL backups and point-in-time recovery, Redis persistence and monitoring, and a dedicated judge pool isolated from application data. Use separate secrets for Clerk callbacks, socket tickets and judge requests. Store production images by digest and size concurrency against machine memory and CPU.

- PostgreSQL is required for authenticated reads and durable mutations. A failed SQL transaction publishes nothing.
- Redis interruptions delay jobs and events. Queued submissions survive in SQL, ranking reads fall back to SQL, and clients poll owner-authorized submission snapshots when disconnected. Rate-limited actions fail closed.
- Judge outages retry and eventually persist an internal error. Queue reconciliation picks up stale work after Redis loss or finalization failures.
- Gateway instances may miss transient messages. They disconnect on Redis loss, then clients resynchronize using persisted API data on reconnect.
- Keep ephemeral application containers free of volume mounts into the judge host. Use the single-daemon Compose topology for development. Run untrusted submissions on separate judge hosts in production.

Operational verification and remaining environment-dependent checks are recorded in [Verification](verification.md).
