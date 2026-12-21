# codenothic API v1

Success responses are `{"data": ...}`. Errors are `{"error":{"code":"...","message":"..."}}`. List responses include an item collection and pagination metadata. Authenticated routes derive identity from Clerk's verified session. Administrator endpoints additionally check the PostgreSQL role. Write requests have bounded JSON payloads.

| Method | Path under /api/v1 | Access | Contract |
| --- | --- | --- | --- |
| GET | /problems | Public | Search, difficulty, topic, company, acceptance, sort, page and per-page |
| GET | /problems/:slug | Public | Published statement, samples, topics, templates and aggregated acceptance |
| PUT, DELETE | /problems/:slug/bookmark | Member | Save or remove a problem |
| GET, POST | /problems/:slug/discussions | Public / member | Paginated threads or create a Markdown discussion |
| POST | /discussions/:id/actions | Member | Comment, reply, like, save or report |
| GET, POST | /submissions | Member | Own history or create a run/submission with server-assigned ID |
| GET | /submissions/:id | Owner | State, version, time, memory and redacted results |
| GET, PATCH | /users/me | Member | Current profile, onboarding and validated profile updates |
| GET | /users/:username | Public | Public profile and public statistics |
| GET | /contests | Public | Scheduled, live and completed events |
| GET | /contests/:slug | Public | Schedule, eligible problem set, standings and personal history |
| POST | /contests/:slug/register | Member | Idempotent registration before end |
| GET | /leaderboard | Public | Global, weekly, monthly or contest rankings |
| GET, PATCH | /notifications | Member | History, unread count and mark one or all read |
| POST | /realtime/token | Member | Short-lived gateway ticket |
| POST | /webhooks/clerk | Signed callback | Identity synchronization |
| POST, PATCH | /admin/:resource | Admin | Problem revisions, editorials, contests and moderation |

## Delivery contracts

Submission mutations accept `problemSlug`, `language`, `source`, `mode`, optional `stdin` for custom runs, and optional `contestSlug` for contest submissions. They return HTTP 202. The client can send an idempotency UUID to safely retry.

Events use `subject:action` names, UTC timestamps, a durable event ID and an owner or public scope. Submission events carry a monotonically increasing version and a redacted status snapshot. The gateway automatically joins a server-derived user room after ticket verification. It never accepts a client-supplied user or private room ID. On reconnect the client reads PostgreSQL-backed state, and when disconnected it polls with capped exponential backoff until a terminal verdict.

List filters for `GET /problems` are `q`, `difficulty`, `topic`, `company`, `acceptance`, `status`, `sort`, `saved`, `page`, and `perPage`. Difficulty values use `EASY`, `MEDIUM`, or `HARD`. Sort values are `number`, `difficulty`, and `acceptance`. Personal filters require an authenticated member. Submission and notification histories accept a `cursor` and return a `nextCursor`.

Leaderboard filters are `scope` and `page`. Set `scope=contest` with the `contest` slug for standings. Contests expose their problem set after the start to registered participants. Completed contests expose the set for review. Private tests and reference solutions are available in the authorized admin workbench.

Versioned administrator mutations are under `problems`, `contests`, `editorials`, and `moderation`. Problem edits require the problem ID and `expectedRevision`. Contest saves require ISO timestamps with a timezone offset and the ordered problem set. Discussion interaction payloads specify an action of `comment`, `like`, `bookmark`, or `report`; likes and bookmarks include the desired `active` boolean.
