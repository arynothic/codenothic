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
