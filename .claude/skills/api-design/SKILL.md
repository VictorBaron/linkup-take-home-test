---
name: api-design
description: Design or review REST endpoints. Use when adding or changing a route, its status codes or its payload.
---

# API design

The style is resource-oriented and close to Stripe's: a reader should guess an endpoint without documentation.

| Intent          | Route                         | Success |
| --------------- | ----------------------------- | ------- |
| List            | `GET /v1/tasks?status=open`   | 200     |
| Read            | `GET /v1/tasks/:id`           | 200     |
| Create          | `POST /v1/tasks`              | 201     |
| Edit fields     | `POST /v1/tasks/:id`          | 200     |
| Business action | `POST /v1/tasks/:id/complete` | 200     |
| Remove          | `DELETE /v1/tasks/:id`        | 204     |

- Plural nouns for resources, kebab-case when they have several words. The id goes in the path, never in the body.
- A state change with a business meaning is an action route, not an edit of `status`.
- `GET` never changes anything.
- Keep nesting shallow: prefer `GET /v1/comments?taskId=…`.
- If the brief imposes `PATCH`, `PUT` or its own routes, follow the brief.

## Errors

Every error is `{ code, message }`: 400 invalid format, 404 unknown resource, 422 refused by a business rule, 500 without internal details.

## Lists

Return a plain array while the list is naturally small. When it can grow, add `limit` (with a maximum) and a cursor, and return `{ data, nextCursor }`.

## Commands that must not run twice

For payments, orders or emails, accept an `Idempotency-Key` and enforce it with a unique constraint.
