---
name: code-review
description: Review a specific diff or pull request for bugs, regressions, and mismatches with project scenarios. Use when asked for review findings on a code change.
---

# Code review

1. Identify the intended change and compare the proposed code with the
   correct base. Inspect the changed paths and their callers. Read relevant
   acceptance criteria in `docs/specs/` on `develop` when the diff
   changes scenario behavior.
2. Trace the behavior from its entry point to its observable outcome.
   Focus the review on failure paths relevant to the change, such as stale
   state, repeated actions, access boundaries, and incomplete updates.
3. Confirm each candidate finding against the diff and existing behavior.
   Give a concrete trigger and user or data impact. Distinguish observed
   defects from open questions and gaps in test coverage.

4. For UI changes, apply `docs/ui-acceptance.md`. Check the PR evidence against
   the final code, the reference boards and design decisions. Report missing
   comparisons, unresolved differences and missing designer sign-off as blockers.

## Deliverable

List actionable findings in priority order, with a file and line, trigger,
impact, and suggested direction. If there are no actionable findings, say
so and identify any material verification gaps.
