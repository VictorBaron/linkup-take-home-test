---
paths:

- "**/*.test.ts"
- "**/*.test.tsx"
- "**/*.fixture.ts"

---

# Testing

| Level       | Target                                 | Dependencies                   |
| ----------- | -------------------------------------- | ------------------------------ |
| Use case    | Business behaviour                     | In-memory repository           |
| HTTP        | Status codes, validation, error bodies | Real app, in-memory repository |
| Integration | Mapping and queries of a repository    | Real Postgres                  |
| Web         | What the user sees and does            | MSW for the network            |

- Name: `should <outcome> when <condition>`. One behaviour per test, arrange / act / assert separated by blank lines.
- Assert on the returned result and on the saved state, through `toSnapshot()`.
- No `vi.mock` or `vi.spyOn` on our own code. Replace a port with an in-memory implementation.
- Build existing state with a fixture based on `fromSnapshot`, so a new creation rule does not break unrelated tests.
- In React, query by role, label or text. Never by class name or test id.
- Do not test the framework, trivial getters, or the same rule at two levels.
