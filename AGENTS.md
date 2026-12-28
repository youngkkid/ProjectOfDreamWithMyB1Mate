# Repository instructions

## Project context

- Read `README.md` before planning or changing project behavior. It records the MVP scope, pilot workflow, proposed stack, and open questions.
- Treat planned features and the technology stack as proposals until the team confirms them.
- Ask for clarification when an unresolved question materially affects the current task.
- Record confirmed changes to scope and architecture in the project documentation.
- Keep unresolved questions explicitly marked as open.
- Maintain a single source of truth for project requirements and architectural decisions. Avoid duplicating documentation.

## Engineering principles

- Keep changes focused on the requested task.
- Prefer simple, maintainable solutions over unnecessary abstractions.
- Follow established project architecture and conventions.
- Do not introduce dependencies without justification.
- Do not refactor unrelated code.
- Make routine implementation decisions independently within agreed project boundaries.

## Decision boundaries

- Request approval before changing the technology stack, established architecture, or public contracts.
- Do not introduce unconfirmed product requirements.
- Do not perform destructive operations without explicit approval.
- Keep secrets, credentials, and personal agent settings outside version control.

## Working in this repository

- Check `git status` before editing and preserve existing changes.
- Start feature and UI branches from current `develop` and target `develop` in pull requests. Reserve `main` for explicitly requested releases.
- Review `git status` and `git diff` before committing.
- Stage only changes related to the current task.
- Use Conventional Commits.
- Do not commit, push, merge, or deploy without explicit approval.
- Never overwrite another contributor's changes without approval.

## Verification

- Run relevant tests, linting, type checks, and builds when available.
- Do not disable checks or weaken tests to make them pass.
- Report verification results, known limitations, and checks that could not be completed.
- Do not claim successful verification without evidence.

## Documentation

- Update relevant documentation when confirmed requirements, architecture, or project behavior change.
- Keep documentation concise, accurate, and consistent with the implementation.
- Distinguish confirmed decisions from proposals.
- Keep shared project instructions independent of specific AI tools whenever possible.
- Avoid duplicating shared instructions in tool-specific configuration files.

## Design

- Follow [UI acceptance](docs/ui-acceptance.md) for all user-visible changes. The implementer owns visual fidelity. Never simplify, substitute or rearrange the approved UI for implementation convenience. Resolve missing states and proposed exceptions with the designer before coding them.
- Keep UI PRs in draft while evidence or fixes are missing. Attach matched comparisons to the PR. Do not merge until the designer explicitly accepts the current UI revision and all differences in scope are resolved or approved. Passing automated checks alone cannot grant design approval.

- Use the shared [design tokens](design/tokens.css), [component styles](design/bundle.css), and [reference boards](design/boards/).
- [Design decisions v2](docs/specs/07-design-decisions-v2.md) override conflicting acceptance criteria. When a board and a scenario disagree and the decisions file does not cover it, ask before implementing.
- `design/**` is read-only in UI tasks. Change the code to match the board, never the design system to match the code. Only the designer changes it, in a separate pull request with a [changelog](design/CHANGELOG.md) entry.
- If a token or component is missing, stop and ask the designer. Do not add it, override it, or pick a near match.
- Put screen-specific layout in `app/*.css`, with dimensions taken from the board. Use existing tokens for colours, spacing, radii, shadows and transitions, and `mc-*` classes for components.
- Adding or editing (client, lesson, payment, package) always opens a panel over the current screen. Never navigate to another page to show a form.
- Before UI work, read [design/CHANGELOG.md](design/CHANGELOG.md) from the top through the latest board export, and the open items in [design QA](docs/design-qa.md).
- Compare affected views with their desktop and mobile reference boards. Record every remaining difference as an open item in design QA; only the designer can accept it. Report remaining gaps and keep [design comparison](docs/design-sync.md) current.
