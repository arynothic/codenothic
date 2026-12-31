# codenothic interface

## Design direction

The InterPrep and Eclipse recordings informed the type hierarchy, alignment, compact controls, and restrained motion. The public landing page gives the headline a large left column and places an interactive Two Sum example beside it. On phones, the headline and calls to action precede the example. The example walks through a fixed public input with a deterministic algorithm trace and links to the real problem for execution. Statistics come from PostgreSQL and the language configuration.

The design uses flat ink and paper surfaces with an ember accent. Green identifies accepted runs, amber identifies pending runs, and red identifies errors. Text accompanies status colors. Geist or Inter is used when installed, with system sans as a fallback. Code, counts, timestamps, and keyboard shortcuts use monospace. Fine rules and a consistent radius organize surfaces and controls. The theme follows the system preference until the user makes a choice.

The app, landing preview, Clerk components, and Monaco editor share CSS color tokens in [globals.css](../src/app/globals.css). Clerk uses the tokens through its appearance variables. Monaco reads the current values when it mounts or the mode changes. [Clerk appearance variables](https://clerk.com/docs/react/guides/customizing-clerk/appearance-prop/variables) · [Monaco theme API](https://microsoft.github.io/monaco-editor/typedoc/functions/editor_editor_api.editor.defineTheme.html)

The landing page and platform share a horizontal navbar. Dashboard, Problems, Contests, and Leaderboard are visible for signed-in users. The More disclosure holds Bookmarks and Settings, with Administration available to admins. The navbar marks the current page or section, stays at the top while scrolling on desktop platform pages, and wraps into a second row on narrow screens.

## Dashboard

Practice progress puts unique solves and the next problem first. The ring and difficulty bars use currently published problems. Streak, judged submission acceptance, and contest rating sit below the breakdown in a separate metrics row.

The Activity widget displays 4, 12, or 26 calendar weeks and a separate seven-day chart. Weeks start on Monday in UTC. Select a square or use the arrow keys to inspect that day's count. The heatmap counts judged submissions, and the recent submissions list also shows custom runs. The dashboard links to suggested problems, saved problems, live and upcoming contests, achievements, and the leaderboard.

## Problem catalog and workspace

The catalog leads with the result count and search. Difficulty and topic have dedicated controls. More filters contains company, acceptance, status, and sort. Filters and pagination use the URL, including when users open a topic from a row. On phones, the compact table prioritizes title, difficulty, status, and bookmarking.

Practice and contest workspaces use the full content width. A shared frame places the statement beside the code editor and its test panel, with Run and Submit beside the language selector. The split stacks on narrow screens, where the Editor link jumps directly to the code pane. The statement width and editor height are keyboard-adjustable and saved per problem and contest.

Monaco assets are served from the application origin and copied from the pinned package at install. A text editor is available while Monaco starts or if the asset fails to load. Language and source drafts are stored locally by problem and contest. Editor formatting delegates to Monaco's active language provider. Ctrl or Cmd + Enter submits, while adding Shift runs the code.

## Interaction

Focus indicators stay visible throughout the site. The homepage example changes only when the reader advances or resets it. Framer Motion manages platform page entry, toasts, verdict changes, and leaderboard row movement. CSS handles short entry and progress transitions, with a reduced-motion fallback. Profile and onboarding forms use React Hook Form and the API validates the submitted profile with Zod.
