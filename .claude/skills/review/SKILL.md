---
name: review
description: Review the current changes against the project rules, the brief or ticket, and real bugs. Use before a commit, before submitting work, or when asked to review a diff.
---

# Review

Review the diff against the base the user gives, or the default branch (`main` below). Include uncommitted and untracked files:

```bash
git diff $(git merge-base main HEAD)
git ls-files --others --exclude-standard
```

Before a final submission, review the whole repo instead of the diff.

Make three separate passes and keep their results separate: code can respect every rule and still miss the brief.

## 1. Brief

Compare with the brief, ticket or request, requirement by requirement. Ask where it is if you cannot find it.

- Missing or partly done.
- Done but wrong. Quote the sentence of the brief.
- Not requested: suggest removing it.

## 2. Bugs

Look for:

- two concurrent requests, a double click, a retry;
- a write that succeeds halfway;
- an error swallowed, or reported as a success;
- empty, null, very long or duplicate input; time zones; rounding;
- a query or update matching more rows than intended, or running in a loop;
- access to someone else's data, secrets or personal data in logs or responses;
- stale data in the UI after a mutation.

Each bug needs a concrete scenario: this input or state, then this wrong result. Drop it if you cannot write one.

## 3. Rules and design

- Breaches of the project rules (`CLAUDE.md`, `.claude/rules`, contributing guide): name the rule.
- A business rule in the wrong place, a leaking layer, a duplicated rule, a missing concept behind repeated conditions.
- Anything to delete: a layer that only forwards, an unused option, an abstraction with one use.
- Tests that would still pass if the behaviour broke.

Skip what the linter and the type checker already catch, and personal taste.

## Report

For each pass, most serious first: `file:line`, the problem, the fix. Check each finding in the code before reporting it. Say so when a pass finds nothing. End with the one thing to fix first, and wait for approval before changing code.
