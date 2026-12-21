# Realtime and notifications

The event envelope has a UUID, a named event type, an optional owner, a UTC timestamp and a payload. Private events set the owner to the internal PostgreSQL user ID. Public events include contest lifecycle and leaderboard invalidation. PostgreSQL stores envelopes in the outbox before the dispatcher publishes to `codenothic:events:v1`.

The browser requests a short-lived ticket from `POST /api/v1/realtime/token`. The app verifies Clerk and signs a 45-second, audience-bound ticket. The gateway checks the ticket signature, expiry and browser origin, then joins only the room determined by the verified subject. There is no client-selected subscription command. Connections rotate every five minutes and refresh their ticket on reconnect. Redis delivery reaches every gateway instance.

Submission events carry the ID, problem ID, verdict and monotonically increasing submission version. Completion includes runtime and memory when available. The browser treats events as invalidations and fetches the owner-authorized snapshot. It deduplicates event UUIDs, ignores older submission versions, resynchronizes when reconnecting and backs off status polling from 600 ms to 12 seconds while disconnected. Terminal verdicts stop polling. During a Redis outage the gateway disconnects clients so they can resume fallback reads.

Notifications are durable PostgreSQL records written with their outbox event. History is owner-scoped and uses cursor pagination. Read updates are idempotent and can mark one notification or all unread entries.
