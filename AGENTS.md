<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Cafe Maps Rules

- Write all Markdown documentation in English. Preserve localized UI strings, quotations, and examples in their original language when the context requires it.
- Files max 300 lines; large component becomes `ComponentName/index.tsx`.
- Fetch code lives in `src/apis/[feature]/index.ts`; no feature API in `src/lib`.
- Split feature code into `hooks`, `helpers`, `constants` only when file would exceed 300 lines or logic is reused.
- Before touching Next APIs, check installed Next version and local docs path; if `node_modules/next/dist/docs/` is missing, use official Next docs.
- Branch names should describe the work only; do not append dates like `-20250820`.
- Push with the `tanlucdev` GitHub account; keep `origin` set to `https://tanlucdev@github.com/tanlucdev/cafe-finder-fe.git`.
