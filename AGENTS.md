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
- Work on a dedicated branch and use pull requests into `main` for integration.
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

- UI follows the Uklad design system in `design/`: import `design/tokens.css`, use the classes from `design/bundle.css`, and read the rules in `design/README.md`. Do not introduce colors, spacing, radii or shadows outside the tokens.
- Every screen has a reference board in `design/boards/` (1440 px PNG). Build the screen to match its board; when the board and an acceptance criterion disagree, follow the criterion and list the difference in `docs/prototype-verification.md` instead of guessing.
- Before reporting a UI task as done, take a 1440×900 screenshot of the screen and compare it with its board (layout, colors, selected states, panels). Report remaining differences.
- Open design fixes are tracked in `docs/design-sync.md`.
