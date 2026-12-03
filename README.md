# Уклад · MVP development

This branch is the development base for «Уклад», an invite-only workspace for tutors, trainers, and mentors. It contains a Next.js, TypeScript, and Tailwind CSS web prototype and a standalone Telegram bot. Each installs from its own npm lockfile. Use Node.js 24 and npm for both.

The [MVP specification](docs/specs/README.md) is the current source for the six scenarios, acceptance criteria, release scope, and open decisions. It consolidates the scenario and December design branches. The [prototype verification report](docs/prototype-verification.md) records the earlier demo checks.

## First server milestone

The [first server milestone](docs/specs/01-first-login.md#first-server-milestone) supports operator invitations, passwordless email sign-in, and saving and reloading the first service. It runs with PostgreSQL and SMTP. The browser demo remains available without those services.

### Run the server locally

Use Node.js 24 and npm, a separate PostgreSQL database for synthetic accounts, and a controlled SMTP inbox such as [Mailpit](https://mailpit.axllent.org/docs/). To use Docker, start PostgreSQL 18 and Mailpit in two terminals.

```sh
docker run --rm --name uklad-db -p 127.0.0.1:5432:5432 -e POSTGRES_USER=uklad -e POSTGRES_PASSWORD=uklad -e POSTGRES_DB=uklad_local postgres:18
docker run --rm --name uklad-mail -p 127.0.0.1:1025:1025 -p 127.0.0.1:8025:8025 axllent/mailpit
```

Run the following commands from the repository root.

```sh
npm ci
cp .env.example .env.local
openssl rand -hex 32
npm run db:migrate
```

Set `UKLAD_EMAIL_TOKEN_KEY` to the generated value before starting the app and mail worker. Keep the same key across the app and worker and keep `.env.local` out of Git. Rotating the key requires reissuing pending messages. Start the web app and the mail worker in separate terminals.

```sh
npm run dev -- --experimental-https
npm run mail:work
```

Use the HTTPS address in `UKLAD_APP_ORIGIN`; it must match the browser origin and the links in messages. Open the [Mailpit inbox](http://127.0.0.1:8025) to read messages. Loopback-only test consent is available with `UKLAD_TEST_CONSENT=1`.

Provision the first operator manually in the database with a known test email. The following example uses the **local** database.

```sql
INSERT INTO users (email, name, timezone, terms_version, privacy_version, is_admin, onboarding_step)
VALUES ('operator@example.test', 'Тестовый оператор', 'UTC', 'test-1', 'test-1', true, 'done');
```

The operator gets a sign-in link at `/login` and issues an invitation at `/operator/invitations`. Refresh the result there to see whether SMTP accepted the message. SMTP acceptance records the outbound Message-ID and does not establish final mailbox delivery. If an invitation fails, check the SMTP configuration and use «Отправить повторно» to issue a fresh link. For sign-in links, use the resend action after 60 seconds.

The specialist can save or skip working hours after saving the first service. Saving stores the weekly schedule and time zone. Skipping saves the time zone without changing any stored hours. Both advance onboarding to the digest step, where the specialist can return to edit hours. Apply the `working-hours` migration on existing local databases as well.

### First client record

From the specialist's workspace, open «Клиенты» or «Ученики» and create a record with a name. The form also accepts a phone number, a Telegram username and an about note. Save to open the record or use «Сохранить и добавить ещё» to keep entering clients. Reopen a record from the list to edit its details. Apply the `clients` migration before using the feature. Use synthetic data for local checks.

### Configure a shared stand

Use a separate migrated database, an approved HTTPS origin, the same secret in the web and mail processes, an approved SMTP provider, a verified sender domain with SPF, DKIM and DMARC, and a test mailbox. Configure approved consent versions and HTTPS text links. Set `UKLAD_TRUSTED_IP_HEADER` to a header overwritten by the trusted proxy and restrict direct access to the app. Without this setting, the application uses one shared IP rate-limit bucket. Exclude invitation paths and verification query strings from access logs. Use the required data location before inviting real specialists.

With the stand and test mailbox available, verify arrival of both invitation and sign-in messages, sender authentication, and that the message links open the stand and can be confirmed. Local tests verify SMTP handoff and the same application flow against a controlled inbox.

### Run the browser demo

Start with `UKLAD_SERVER=0` or leave the variable unset.

```sh
npm ci
npm run dev
```

Open [the local prototype](http://127.0.0.1:3000). Enter an example email, select «Открыть ссылку для входа · демо», and click «Войти». Complete onboarding, skipping the working hours and digest steps if desired. On Home, select «Добавить демоданные», then open the calendar, a lesson, and its client card. Demo changes are stored in the browser.

## Run the Telegram bot

Run the following commands from the repository root.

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

Run the existing checks from the repository root. The baseline `5f5cb37` has no GitHub Actions workflow for these scripts.

Run the following commands from the repository root.

```sh
npm run lint
npm run typecheck
npm run build
npm --prefix bot run lint
npm --prefix bot run typecheck
```

### First server integration tests

Create a fresh disposable PostgreSQL database for the suite. Configure its URL separately and apply migrations before running. The tests add synthetic rows to this database. They open a local HTTPS origin and a controlled SMTP listener, so no external mail credentials or Mailpit instance are needed.

```sh
export UKLAD_TEST_DATABASE_URL=postgresql://uklad:uklad@127.0.0.1:5432/uklad_test
DATABASE_URL="$UKLAD_TEST_DATABASE_URL" npm run db:migrate
npx playwright install chromium
npm run test:server
```

The runner uses OpenSSL for its temporary certificate. Set `UKLAD_TEST_BROWSER_CHANNEL=chrome` to use an installed Google Chrome and `UKLAD_TEST_PORT` to select another free loopback HTTPS port. The test names identify the acceptance criteria they cover.
