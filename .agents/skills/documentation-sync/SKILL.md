---
name: documentation-sync
description: Reconcile project documentation with a confirmed change to requirements, architecture, or implemented behavior. Use when asked to audit documentation drift or update affected docs.
---

# Documentation sync

1. Identify the confirmed change and the evidence for it, such as an agreed
   decision, a merged diff, or a reproduced behavior. Note the relevant
   revision or acceptance criterion when available.
2. Find where the affected statement is maintained. Use `README.md` for
   project context and the scenario index in `docs/specs/` on
   `origin/scenario` to locate scenario details. Check related references
   for stale summaries or links.
3. Compare the documented statement with the evidence. Call out conflicts
   that require a decision, for example when behavior differs from an
   accepted criterion and the intended behavior is unclear.
4. Propose the smallest edit at the source of the decision. Apply it when
   the task authorizes edits. Check affected links and AC references.

## Deliverable

List the affected documents and the evidence behind each proposed or applied
change. Include any unresolved conflict and the decision needed to resolve it.
