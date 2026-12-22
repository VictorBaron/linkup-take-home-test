---
paths:

- "apps/api/**"

---

# API architecture

```
src/<module>/
  domain/                      # entities, errors, repository ports
  application/                 # one class per use case, with its test
  infrastructure/
    http/                      # controller, presenter, HTTP test
    persistence/               # Prisma repository, in-memory repository
  <module>.module.ts           # binds ports to adapters
```

- Dependencies point inward: `infrastructure → application → domain`.
- `domain` imports no framework, no Prisma and no contract. `application` may import `@Injectable` from Nest, nothing else from it.
- Entities hold the business rules and change only through methods named after the business (`complete`, not `setStatus`).
- An entity has two entry points: `create` applies the rules for something new, `fromSnapshot` restores something already stored. `toSnapshot` returns a copy.
- A use case loads, calls the entity, saves. If it contains a business `if`, move that rule to the entity.
- Ports are abstract classes in `domain`, so Nest can inject them without tokens.
- Controllers validate with a contract schema, call one use case and map the result with a presenter.
- Pure reads that need no rule may go through a use case that only calls the repository. Do not invent logic for it.

## Errors

- Business errors extend `DomainError` (422) or `NotFoundError` (404) and carry a stable `code`.
- Never throw an `HttpException` from `domain` or `application`. `ApiExceptionFilter` does the mapping.

## Not by default

CQRS buses, domain events, generic base repositories, auth. Add one only when the brief needs it, and explain it in the README.
