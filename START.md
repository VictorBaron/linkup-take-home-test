# Starting a new project

Delete this file once done.

## 1. Before any code

- **Check the AI policy** of a take-home test. If nothing is said, ask. If AI is forbidden, do not use it at all: removing `.claude` is not enough.
- **Check the imposed stack.** If the brief comes with its own repo or tools, use those and leave this template aside.

## 2. Set up

1. Create a repo from this template, clone it, then run `pnpm install && pnpm dev`.
2. Rename `fullstack-starter` in `package.json`, and the titles in `CLAUDE.md` and `apps/web/index.html`.
3. Save the brief in `docs/brief.md` if you are allowed to publish it. The `review` skill compares the code with it.
4. Commit this state on its own, before any work on the brief, and put its hash in the README under "Starting point".

## 3. Build

1. Build the first real feature with `tasks` as the model.
2. Delete the example:
   - `apps/api/src/tasks`, and `TasksModule` in `app.module.ts`
   - `apps/web/src/modules/tasks` and `apps/web/src/pages/TasksPage.tsx`, and its route in `App.tsx`
   - `packages/contracts/src/tasks.ts`, and its export in `index.ts`
   - the `Task` model in `schema.prisma` and `apps/api/prisma/migrations`, then `pnpm db:reset` and `pnpm db:migration init`

## 4. Submit

1. Fill in the README. Remove whatever you could not defend in an interview.
2. Run the `review` skill on the whole repo.
3. Follow the README from a fresh clone.
