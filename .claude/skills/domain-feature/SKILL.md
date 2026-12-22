---
name: domain-feature
description: Add a full-stack feature slice, from the contract to the React widget. Use when starting a new module or adding a use case to an existing one.
---

# Domain feature

Follow `tasks` as the reference. Deliver one thin slice that works end to end before starting the next.

1. **Model.** Name the entity, its states, its rules and its refusals with the words of the brief. Several entities: decide which one protects each rule, and link the others by id.
2. **Contract.** Add the input and output schemas in `packages/contracts/src/<module>.ts`. The contract checks the format (length, type, enum); business rules stay in the entity.
3. **Tests.** Apply the `test-first` skill to the use cases and the HTTP layer.
4. **Domain and application.** Entity, errors, repository port, use cases, in-memory repository.
5. **Persistence.** Edit `schema.prisma`, run `pnpm db:migration <name>`, write the Prisma repository and its integration test.
6. **HTTP.** Controller and presenter, following the `api-design` skill. Register the module in `AppModule`.
7. **Web.** Apply the `front-end` skill.
8. **Verify.** `pnpm check`, `pnpm test:integration`, then use the feature in the browser.

## Watch for

- A save that touches several tables: one transaction inside the repository.
- Two requests changing the same row: a unique constraint or a conditional update, not a read followed by a write.
- A query inside a loop: load the batch in one query.
- Money in integer cents; dates in UTC.
