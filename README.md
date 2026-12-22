# News search engine

<One sentence: what this application does.>

## Run it

Requirements: Node 24, pnpm 10, Docker.

```bash
pnpm install
pnpm dev
```

- Web: http://localhost:5173
- API: http://localhost:3000/v1

`pnpm dev` creates `.env`, starts PostgreSQL on port 5433 and applies the migrations. To use other ports, edit `.env`.

## Check it

```bash
pnpm check               # lint, types, unit tests, build
pnpm test:integration    # repositories against PostgreSQL
```

## How it is organised

- `apps/api`: NestJS. Each module separates `domain` (rules), `application` (use cases) and `infrastructure` (HTTP, Prisma).
- `apps/web`: React. Pages place widgets, widgets load the data, UI components only receive props.
- `packages/contracts`: Zod schemas shared by both, so the API and the UI cannot drift apart.

## Decisions

| Decision | Why | Trade-off |
| -------- | --- | --------- |
| <…>      | <…> | <…>       |

## Assumptions

- <What the brief left open, and what I chose.>

## Starting point

The setup (tooling, project structure, shared error handling, Claude rules) comes from my own starter. The work for this project starts after commit `93fdb14`.

I used Claude Code with the rules in `.claude`. <How I used it, and what I checked myself.>

## With more time

- <What I left out on purpose, most useful first.>
