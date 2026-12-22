# News search engine

pnpm monorepo: a NestJS API, a React app, and the Zod contracts they share.

- `apps/api` — NestJS 12, Prisma 7, PostgreSQL. Light hexagonal architecture.
- `apps/web` — React 19, Vite, Tailwind 4, TanStack Query, React Hook Form.
- `packages/contracts` — Zod schemas. The API validates with them, the web app infers its types from them.

`tasks` is the reference feature. Copy its structure, not its behaviour, and delete it once a real feature exists.

## Commands

```bash
pnpm dev                    # .env + Postgres + migrations + API + web
pnpm check                  # lint, typecheck, unit tests, build (no Docker needed)
pnpm test:integration       # repositories against a real Postgres (needs pnpm db:up)
pnpm lint:fix
pnpm db:migration <name>    # create and apply a migration after editing schema.prisma
```

## Working agreement

1. The brief wins over every rule in this repo.
2. Write the behaviour tests first (`test-first` skill), then the code.
3. Build only what the brief asks for. Write other ideas in the README under "With more time".
4. A task is done when `pnpm check` passes. Run `pnpm test:integration` too if persistence changed.
5. Record every decision a reviewer could question in the README.

Rules live in `.claude/rules`, workflows in `.claude/skills`.
