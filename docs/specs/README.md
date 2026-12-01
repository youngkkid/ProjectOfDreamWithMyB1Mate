# MVP specs

Scenario specs for the MVP. Each scenario has a human part (decisions, screens, flows, edge cases) and a section for agents (“Implementation notes for agents”) with the data model, logic, routes and numbered acceptance criteria (AC-N.M).

The source of truth is the Claude doc “Mini CRM: Scenarios and MVP”. These files are its markdown export; diagrams are not exported and are marked in the text.

| # | File | Scenario | Priority | Status |
|---|---|---|---|---|
| 0 | [00-overview.md](00-overview.md) | Overview: decisions, data model, MVP scope, screen map | — | Done |
| 1 | [01-first-login.md](01-first-login.md) | First login: invites, magic link, onboarding | P0 | Done |
| 2 | [02-client-card.md](02-client-card.md) | Client card and client list | P0 | Done |
| 3 | [03-schedule.md](03-schedule.md) | Schedule: lessons, series, calendar | P0 | Done |
| 4 | [04-payments-packages.md](04-payments-packages.md) | Payments, balance, packages | P0 | Done |
| 5 | [05-home-close-day.md](05-home-close-day.md) | Home dashboard and “Close the day” | P0 | Done |
| 6 | [06-templates-telegram.md](06-templates-telegram.md) | Message templates and Telegram bot | P0 | Done |
| 7 | — | Groups | P1 | Not written |
| 8 | — | Online booking | P1 | Not written |

## How to use with agents

1. Read `00-overview.md`, then the scenario you are implementing. Later scenarios extend the data model of earlier ones.
2. Start with the scenario's data model and migrations, then implement acceptance criteria block by block (A, B, C…).
3. Reference AC numbers in commit messages and PR descriptions.
4. The stack is not confirmed yet (see the open questions in the [project README on main](https://github.com/youngkkid/ProjectOfDreamWithMyB1Mate/blob/main/README.md#open-questions)); do not pick one without approval.
