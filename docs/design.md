# codenothic interface

Use Geist where installed, with system sans fallback. Code uses a monospace stack. Navigation puts Problems, Contests and Leaderboard first. The marketing page leads with the specified headline beside a compact editor preview.

The application uses cream surfaces in light mode and cocoa surfaces in dark mode, with warm orange for primary actions and berry accents in the editor and dashboard. Green identifies accepted runs, amber identifies pending runs, and red identifies errors. Statuses always include readable text. Shared controls provide visible focus, a standard disabled state, and consistent spacing. The theme switcher follows the system preference until the user chooses a mode.

The app, landing preview, Clerk components, and Monaco editor share CSS color tokens in [globals.css](../src/app/globals.css). Clerk uses the tokens through its appearance variables. Monaco reads the current values when it mounts or the mode changes. [Clerk appearance variables](https://clerk.com/docs/react/guides/customizing-clerk/appearance-prop/variables) · [Monaco theme API](https://microsoft.github.io/monaco-editor/typedoc/functions/editor_editor_api.editor.defineTheme.html)

## Dashboard

The dashboard's orange and berry overview uses the app-wide palette. The progress ring and difficulty bars use unique solves against currently published problems. The hero also shows the current practice streak, judged submission acceptance, and contest rating.

The Activity widget displays 4, 12, or 26 calendar weeks and a separate seven-day chart. Weeks start on Monday in UTC. Select a square or use the arrow keys to inspect that day's count. The heatmap counts judged submissions, and the recent submissions list also shows custom runs. The dashboard links to suggested problems, saved problems, live and upcoming contests, achievements, and the leaderboard. Progress fills and section entrances have reduced-motion fallbacks.

## Problem catalog and workspace

The catalog leads with the result count and search. Difficulty and topic have dedicated controls. More filters contains company, acceptance, status, and sort. Filters and pagination use the URL, including when users open a topic from a row. On phones, the compact table prioritizes title, difficulty, status, and bookmarking. The workspace shows the problem ID, acceptance, and topics.

Practice and contest workspaces use the full content width. A shared frame places the statement beside the code editor and its test panel, with Run and Submit beside the language selector. The split stacks on narrow screens, where the Editor link jumps directly to the code pane. The statement width and editor height are keyboard-adjustable and saved per problem and contest.

Monaco assets are served from the application origin and copied from the pinned package at install. A text editor is available while Monaco starts or if the asset fails to load. Language and source drafts are stored locally by problem and contest. The horizontal workspace split and editor height have keyboard-accessible handles. Editor formatting delegates to Monaco's active language provider. Ctrl or Cmd + Enter submits, while adding Shift runs the code.

Framer Motion animates platform page entry, toast presence, verdict changes and leaderboard row movement. Its global configuration follows the OS reduced-motion preference. Native dialogs, disclosure panels and empty/loading states use CSS transitions and semantic browser controls. Profile and onboarding forms use React Hook Form and the API validates the submitted profile with Zod.
