---
name: scenario-to-tests
description: Map numbered MVP scenario acceptance criteria to manual or automated tests. Use when planning test coverage for a scenario, checking gaps, or implementing tests for named AC IDs.
---

# Scenario to tests

1. Open the scenario and related definitions in `docs/specs/` on
   `origin/scenario`. Use the scenario index to find the specification.
   Read the requested criteria and any criteria they explicitly reference.
2. Inspect existing tests and map each requested AC ID to the behavior
   already covered. Capture the starting state, action, and observable
   result. Add negative or boundary cases implied by the criterion, such as
   retrying an action with a side effect.
3. Pick the narrowest existing test level that can verify the behavior.
   Assign manual checks where the assertion requires human judgment or an
   unavailable integration. Record missing fixtures and ambiguities by AC ID.
4. If asked to write tests, implement the agreed cases using the repository's
   current test setup. Record which cases were run and their outcomes.

## Deliverable

Return a coverage map with AC ID, expected behavior, test or manual check,
and status. Identify any gap that prevents the criterion from being verified.
