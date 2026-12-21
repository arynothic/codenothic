# Practice catalog

The bundled catalog contains 153 problems. The difficulty counts round the 20% Easy, 65% Medium, and 15% Hard targets to whole problems.

| Difficulty | Problems |
| --- | ---: |
| Easy | 31 |
| Medium | 99 |
| Hard | 23 |

Use the topic and difficulty filters on the Problems page to build a practice sequence. Start with arrays, hashing, strings, and linked lists. Move on to prefix sums, sorting, binary search, sliding windows, intervals, stacks, heaps, and tries. Continue with tree traversals, graph connectivity, shortest paths, backtracking, and dynamic programming. Hard exercises include range-sum counting, strongly connected components, bitmask routing, and maximum flow.

## Loading the catalog

`docker compose up --build -d` builds the updated images and runs the catalog seed after migrations. With current images on a running stack, run `docker compose run --rm migrate npm run db:seed:catalog` to load the catalog separately. For a native environment, run `npm run db:deploy` followed by `npm run db:seed:catalog`.

An empty database gets the full published catalog. On an existing database, the seed fills missing entries by slug and preserves identifiers, publication state, and existing revisions. A database with archived problems or additional admin-created problems can have a different visible count. For sample contests, profiles, an editorial, and queued submissions, run the full development seed with `npm run db:seed`.

## Curating problems

- Add definitions to the matching module under [prisma/catalog](../prisma/catalog). [prisma/problems.ts](../prisma/problems.ts) includes the original 30 and gathers the topic modules in seed order.
- Specify input and output formats, limits, arithmetic conventions, and any tie-breaking or sentinel values. Each new definition needs two public cases and at least two hidden cases with distinct inputs.
- Include edge cases that catch common wrong solutions. The seed uses deterministic fixtures to compute expected outputs. Published problem pages show the first two cases. [Judge](judge.md)
- Use the admin workbench to revise problems already installed. It creates a new revision and retains the judging context for existing submissions and contest problems. [Administration](admin.md)
- Run `npm test` to validate the catalog. Run the live integration suite against a freshly seeded test database to verify pagination and counts. [Verification](verification.md)
