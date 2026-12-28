# Уклад · MVP development

This branch is the development base for «Уклад», an invite-only workspace for tutors, trainers, and mentors. It contains a Next.js, TypeScript, and Tailwind CSS web prototype and a standalone Telegram bot. Each installs from its own npm lockfile. Use Node.js 24 and npm for both.

The [MVP specification](docs/specs/README.md) is the current source for the six scenarios, acceptance criteria, release scope, and open decisions. It consolidates the scenario and December design branches. The [prototype verification report](docs/prototype-verification.md) records the earlier demo checks.

The [design system](design/README.md) contains the desktop and mobile references. [Design comparison](docs/design-sync.md) tracks changes to the prototype.

## UI delivery

Target `develop` for development. Follow [UI acceptance](docs/ui-acceptance.md) and copy the [PR checklist](.github/pull_request_template.md) into UI PRs if GitHub does not prefill it. Track unresolved issues in [design QA](docs/design-qa.md).

## Run the web prototype

From the repository root:

```sh
npm ci
npm run dev
```

Open [the local prototype](http://127.0.0.1:3000). Enter an example email, select «Открыть ссылку для входа · демо», and click «Войти». Complete onboarding, skipping the working hours and digest steps if desired. On Home, select «Добавить демоданные», then open the calendar, a lesson, and its client card. Demo changes are stored in the browser. The prototype simulates sign-in, payments, and Telegram connection and uses fictional records.

## Run the Telegram bot

From the repository root:

```sh
cd bot
npm ci
cp .env.example .env.local
```

In `bot/.env.local`, set `TELEGRAM_BOT_TOKEN` to a test token from [@BotFather](https://t.me/BotFather). Keep this local file out of Git. From `bot/`, run:

```sh
npm run bot:dev
```

The bot uses outbound access to Telegram and long polling. Open the link it prints, then send `/start`, `/help`, and `/test` in the private chat. The commands return an introduction, help, and an example reminder. Account linking and scheduled reminders still need to be implemented.

## Checks

From the repository root:

```sh
npm run lint
npm run typecheck
npm run build
npm --prefix bot run lint
npm --prefix bot run typecheck
```
