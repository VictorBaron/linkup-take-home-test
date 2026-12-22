---
name: front-end
description: Structure and write React code in apps/web. Use when adding a page, a widget, a form or a data-fetching hook.
---

# Front-end

```
src/
  app/                    # providers and router
  pages/                  # layout only
  modules/<module>/
    api/                  # HTTP calls, TanStack Query hooks
    model/                # pure TypeScript rules, only when needed
    ui/                   # components driven by props
    widgets/              # data + state + ui, with the tests
  shared/                 # HTTP client, generic UI
  test/                   # MSW server, render helper
```

Imports go one way: `pages → widgets → ui, api, model → shared`.

- **Pages** read route params and place widgets. No query, no rule.
- **Widgets** own the queries and mutations and pass plain props down.
- **`ui`** never imports TanStack Query or the HTTP client.
- **`model`** never imports React.

## Data

- Server state stays in TanStack Query. Never copy it into `useState`.
- Query keys live next to the hooks. A mutation invalidates the keys it affects, not the whole cache.
- Filters, tabs and pagination that a user may share go in the URL.
- Compute derived values during render, not in an effect.

## Every screen handles

- loading (`role="status"`), empty (with what to do next), error (`role="alert"` with a retry);
- a pending mutation (disabled button) and a failed one (message shown, input kept).

## Forms

React Hook Form with `zodResolver` and the contract schema. Labels linked to inputs, errors linked with `aria-describedby`.

## Styling

Tailwind utilities in the component. Shared components expose a `variant`, not a `className`. Check keyboard use, focus and a 375 px wide screen.
