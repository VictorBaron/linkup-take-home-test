# Code style

- Objects in the domain, functions everywhere else.
- Early returns; at most two levels of nesting.
- One function, one level of abstraction. If describing it needs "and", split it.
- Prefer one argument. Group several into an object. No boolean flag that switches behaviour.
- Names say what a thing means in the business. One verb per concept across the codebase.
- Name the literals that encode a rule (`TITLE_MAX_LENGTH`).
- Extract duplicated business rules at once. Leave look-alike code alone until a third copy shows a real pattern.
- No `any`, no cast to silence the compiler. Validate unknown data with Zod at the boundary.
- Never swallow an error: handle it, or let it reach the filter or the UI.
- Comments explain why, never what.
- No option, layer or parameter for a need that does not exist yet.
