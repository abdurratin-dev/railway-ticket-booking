<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

## Repo layout

- **pnpm workspace monorepo** (`pnpm-workspace.yaml`): `apps/web` (Next.js 16 App Router), `apps/server` (Express 5 + TS), `packages/shared` (cross-app TS types/constants), `packages/config` (shared `tsconfig.base.json`), `docs/` (approved design documents — the contract for upcoming features). Run every command from the repo root; `packageManager: pnpm@12.26.0` is pinned (corepack).
- Scaffold stage only: **no business modules, no DB models, no Zod** (forbidden by project rules) — validation will be hand-rolled per module. Do not resurrect the deleted legacy `api/`/`server/` directories (old code lives in git history).
- No CI and no test suites yet; `AGENTS.md` blocks above and `apps/web/AGENTS.md` are machine-managed by `next dev` — never edit or delete them.

## Commands (repo root)

- `pnpm dev` — shared build, then web (:3000) + server (:5000) in parallel; `pnpm dev:web` / `pnpm dev:server` for one app (both pre-build `packages/shared` first).
- `pnpm build` — everything, topological (shared → apps); `pnpm build:web` / `pnpm build:server` for one app.
- `pnpm type-check` — all packages (`tsc --noEmit`); `pnpm lint` (ESLint flat configs); `pnpm format` (Prettier; `**/AGENTS.md` is ignored to protect managed blocks).

## Quirks worth knowing

- **Backend layout (`apps/server`):** modular monolith — `src/modules/<name>/{route,controller,service,model}.ts` with the pattern documented in `src/modules/README.md` (`health/` is the working reference). Controllers never touch Mongoose; services throw `AppError` subclasses (`src/types/errors.ts`); responses only via `sendSuccess`/`sendError` (`src/utils/response.ts`); route tree lives in `src/routes/index.ts`. Env is validated fail-fast in `src/config/env.ts` — **the server refuses to boot without a valid `MONGODB_URI`**, so copy `apps/server/.env.example` → `.env` before `pnpm dev:server`, and expect a running MongoDB (it exits otherwise by design).

- **Fresh-clone order:** `pnpm install` → `pnpm build` (or start a dev server once) → then `pnpm type-check`. Next's generated globals (`LayoutProps`, `PageProps`) live in `.next/types` and don't exist before the first dev/build run.
- **`packages/shared` must be built to `dist/`** before any consumer type-check/build; the root scripts chain this for you — running a filtered command like `pnpm --filter @parcelpro/server type-check` directly on a clean tree will fail.
- **ESM strictness** in `apps/server` and `packages/shared`: `module: Node16` + `"type": "module"` — relative imports in `.ts` files must end in `.js` (e.g. `import app from './app.js'`).
- **Web → API only through the same-origin proxy:** `/api/*` is rewritten to `API_PROXY_TARGET` (default `http://localhost:5000`) in `apps/web/next.config.ts`; never call `localhost:5000` from browser code.
- **Response envelope:** every API response is `{ success, message, data }` (`packages/shared` exports the types); errors go through the global error handler.
- **Tailwind CSS v4** is wired as a Turbopack loader rule in `next.config.ts` — there is deliberately no `postcss.config`; shadcn/ui (v4, Base UI preset) adds components with `pnpm shadcn add <name>` from `apps/web`.
- **Next.js 16 docs:** read `apps/web/node_modules/next/dist/docs/` before writing Next code (this Next differs from older versions).

## Suggested verification order

`pnpm lint` → `pnpm type-check` → `pnpm build` (no tests to run yet). Quick smoke: `pnpm dev:server` + `curl localhost:5000/api/v1/health`, `pnpm dev:web` + `curl localhost:3000/api/v1/health` (proxied).
