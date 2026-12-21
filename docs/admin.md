# Administration

Administrator authorization is enforced using the PostgreSQL role on both the page and the API. Self-service profile and Clerk provisioning paths assign no administrative permissions. Grant the first role through an authenticated database operator after that user signs in.

```sql
UPDATE "User" SET role = 'ADMIN' WHERE "clerkId" = '<your-verified-Clerk-user-id>';
```

The administration page shows registrations, catalog metrics, live contests, judge queue counts and worker heartbeats. Use the problem editor to enter Markdown, tags, limits, test cases, language-specific starter code and private reference solutions. Published revisions require at least one public and one hidden test. Saving creates a new immutable revision and uses optimistic concurrency. Archiving removes the problem from public practice. Existing submissions and contest snapshots keep their original revision.

Contest problems are pinned to their current revision when the contest is saved. Review schedules and scoring before publication. A contest's configuration is locked when it starts. Retain private contest problems in Draft until the intended practice release.

Use the editorial form for public solution explanations. Keep test data and reference implementations in the private problem editor. User suspensions block authenticated application access. Discussion and comment moderation hides public content and preserves private audit context. Reports can be resolved or dismissed.
