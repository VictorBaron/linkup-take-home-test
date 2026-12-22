---
name: test-first
description: Write the behaviour tests of a feature or bug fix before its code. Use when adding or changing business logic, an endpoint, a query or a UI component.
---

# Test first

Tests are written before the code, all at once. There is no test-by-test cycle.

1. **Read the project's testing rules** (`CLAUDE.md`, `.claude/rules`, existing tests) and follow them over this skill.
2. **List the behaviours** from the request: the main path, each business rule, each refusal, each edge case that can really happen. If a rule is left open, ask or note the assumption.
3. **Pick the level** for each one: the cheapest test that would catch the bug. Business rules through the use case or service, status codes through HTTP, queries against a real database, UI through what the user sees.
4. **Write every test of the slice** against the API you wish you had.
5. **Run them.** They must fail because the behaviour is missing. A test that already passes proves nothing: fix it.
6. **Write the code**, clean from the start, until everything passes.
7. **Run the project's full check**: lint, types and tests.

If a test fails after step 5, suspect the code first. Change the test only if it contradicts the request, and say so.

## Good tests

- Name: `should <outcome> when <condition>`. One behaviour per test.
- Assert on results and saved state, not on calls.
- Replace external systems with in-memory versions. Do not mock your own code.

## Bug fix

Reproduce the bug with one failing test, fix the cause, keep the test.

## Skip it for

Configuration, styling, documentation, throwaway prototypes, and refactors already covered by tests.
