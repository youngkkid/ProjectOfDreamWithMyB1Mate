---
name: ui-verification
description: Verify a running screen or user flow for responsive layout, interaction, keyboard navigation, and visible UI states. Use when asked to test a rendered interface or confirm a visual or interaction fix.
---

# UI verification

1. Identify the screen, route, build, and actions to check. Read the relevant
   acceptance criteria and use the project's current run instructions. Use
   demo data or a designated test account.
2. Walk through the flow at a narrow and a wide viewport. Check whether
   primary actions remain visible, content fits, and controls behave as
   expected. Record the viewport and starting state for any issue.
3. Repeat the main path using the keyboard. Check visible focus and, where
   applicable, that opening and closing a dialog moves focus appropriately.
   Exercise relevant empty, invalid, loading, and error states when reachable.
4. Reproduce each issue once more and capture the smallest set of steps that
   shows it. Mark inaccessible screens or states as unverified.

## Deliverable

Report what was tested and what remains unverified. For each issue give the
route, viewport, starting state, steps, expected result, and observed result.
