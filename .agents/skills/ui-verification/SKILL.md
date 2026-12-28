---
name: ui-verification
description: Verify a running screen or user flow for responsive layout, interaction, keyboard navigation, and visible UI states. Use when asked to test a rendered interface or confirm a visual or interaction fix.
---

# UI verification

Apply the full matrix in `docs/ui-acceptance.md`, including intermediate widths, stress data, motion in both directions and regression checks for shared controls. Link the evidence in the PR and block acceptance for missing checks or unapproved differences.

1. Identify the screen, route, build, and actions to check. Read the relevant
   acceptance criteria and use the project's current run instructions. Use
   demo data or a designated test account.
2. For visual work, open the matching desktop and mobile boards in
   `design/boards/`. Capture the screen at the board width (1440 and 390 px) in
   the same state and compare side by side: layout, order, sizes, spacing,
   colours, and text. List every difference. Apply
   `docs/specs/07-design-decisions-v2.md` where it overrides a board. Confirm
   that the task diff leaves `design/` unchanged.
3. Walk through the flow at a narrow and a wide viewport. Check whether
   primary actions remain visible, content fits, and controls behave as
   expected. Record the viewport and starting state for any issue.
4. Repeat the main path using the keyboard. Check visible focus and, where
   applicable, that opening and closing a dialog moves focus appropriately.
   Exercise relevant empty, invalid, loading, and error states when reachable.
5. Reproduce each issue once more and capture the smallest set of steps that
   shows it. Mark inaccessible screens or states as unverified.

## Deliverable

Report what was tested and what remains unverified. For each issue give the
route, viewport, starting state, steps, expected result, and observed result.
For visual work, name the boards compared and record remaining differences as
open items in `docs/design-qa.md`. Only the designer can accept a difference.
