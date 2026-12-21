# codenothic interface

Use Geist where installed, with system sans fallback. Code uses a monospace stack. Navigation puts Problems, Contests and Leaderboard first. The marketing page leads with the specified headline beside a compact editor preview. Platform pages use border-separated rows and a restrained sidebar. The problem workspace dedicates its horizontal space to the statement and editor, with keyboard-accessible resize handles and a stacked mobile fallback.

Light uses white, #FAFAFA and #F4F4F5. Dark uses #09090B, #111113 and #18181B. Borders use #E4E4E7 or #27272A. Indigo identifies primary interactions, emerald identifies accepted results, amber identifies pending states and rose identifies errors. Statuses always include readable text. Shared UI controls provide visible focus, a standard disabled state and consistent spacing. Use sparse line illustrations and respect reduced-motion preferences.

## Workspace behavior

Monaco assets are served from the application origin and copied from the pinned package at install. A text editor is available while Monaco starts or if the asset fails to load. Language and source drafts are stored locally by problem and contest. The horizontal workspace split and editor height have keyboard-accessible handles. Editor formatting delegates to Monaco's active language provider. Ctrl or Cmd + Enter submits, while adding Shift runs the code.

Framer Motion animates platform page entry, toast presence, verdict changes and leaderboard row movement. Its global configuration follows the OS reduced-motion preference. Native dialogs, disclosure panels and empty/loading states use CSS transitions and semantic browser controls. Profile and onboarding forms use React Hook Form and the API validates the submitted profile with Zod.
