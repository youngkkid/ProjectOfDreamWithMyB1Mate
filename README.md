# Client and Booking Manager

An invite-only web app for self-employed tutors, trainers, and mentors who run a steady flow of clients through chats, notes, and spreadsheets. The MVP brings clients, schedule, and payments into one place and gives the specialist a daily view of what is coming up and who still owes money.

Psychologists and other specialists who store sensitive client information are out of scope for now.

**Project status:** The visual prototype is available locally. MVP scenarios 1–6 are specified. The [visual prototype stack](#visual-prototype-stack) is agreed, while the options for the full application are still [proposals](#proposed-stack). Design brief: [Figma](https://www.figma.com/design/Ys8EhoUAdMxDfj3uNq3YQB/Untitled?node-id=21-9).

## Confirmed decisions

Product decisions agreed on 2026-11-30.

| Area | Decision |
| --- | --- |
| Audience | All three niches from day one (tutors, trainers, mentors). Differences are covered by service settings and interface wording ("student" for tutors, "client" for others), not separate modes. |
| Sign-in | Passwordless: sign-in links by email. Links are single-use and expire in 15 minutes; sessions last 30 days. A link only signs in after a button press on the landing page, so email scanners cannot consume it. |
| Invitations | Beta is invite-only. Invitations expire after 7 days. The login screen has a "request beta access" form; requests appear in the admin panel. |
| Revoked testers | Revoking access ends all sessions and blocks sign-in. The tester's data is kept. |
| Onboarding | Profession → services (at least one service with name, duration, and price is required) → working hours (optional) → daily digest via Telegram (optional, also available later in settings). |
| Client records | Only the name is required. One contact person per client (for example, a parent) who can be marked as payer and reminder recipient. Duplicate phone or Telegram numbers trigger a warning; matching names show a hint. Clients are archived, not deleted, once they have lesson or payment history. |
| Client card | Header, one-line summary, a pinned "about the client" note, and a single timeline of lessons, payments, and notes. Notes can be flagged "remind me before the next lesson". |
| Schedule | One-off lessons and recurring series (for example, Tue/Thu 18:00) with "this lesson only" or "this and following" rescheduling. Day and week views. |
| Payments | Per-lesson payments and prepaid packages ("8 lessons") with automatic deduction and remaining balance. Attendance and payment status are stored per participant, not per lesson. |
| Tax receipts | "Мой налог" receipt generation is planned for v2. The MVP stores a "receipt issued" flag on each payment. |
| Client messages | Copy-ready templates that open the recipient's Telegram chat. Automatic delivery to clients only for those who linked the Telegram bot. |

## MVP scope

P0 is required to start the beta. P1 is part of the MVP but may ship two or three weeks into the beta.

| Module | Scope | Priority |
| --- | --- | --- |
| Admin panel | Testers, invitations, resend and revoke, sign-in links for support, beta requests | P0 |
| Sign-in and onboarding | Passwordless sign-in, onboarding steps, notification settings | P0 |
| Clients | List with search and filters, client card, contact person, notes, tags, archive | P0 |
| Services | Name, duration, price, individual or group format | P0 |
| Schedule | One-off lessons, recurring series, rescheduling, cancellations, day and week views | P0 |
| Payments and packages | Payments, packages with deduction, outstanding balances, monthly totals | P0 |
| Home screen | Today and tomorrow, "close the day" (mark past lessons), money owed, packages running low | P0 |
| Message templates | Confirmation, reminder, reschedule, cancellation, payment, package renewal | P0 |
| Specialist reminders | Daily digest via Telegram or email | P0 |
| Groups | Group lessons with per-participant attendance and payment | P1 |
| Client reminders | Automatic reminders 24 and 2 hours ahead for clients who linked the bot | P1 |
| Online booking | Public page where clients pick a free slot | P1 |

Out of scope for the MVP: tax receipt integration, online payments, mobile apps, calendar sync, client import, multi-specialist accounts, homework and files.

## Scenarios

Each scenario has a human-readable part (screens, edge cases) and an agent-ready part (data model, routes, numbered acceptance criteria).

| # | Scenario | Status |
| --- | --- | --- |
| 1 | First login: invitation, sign-in, onboarding, beta requests | Specified (AC-1.1–AC-1.38) |
| 2 | Client card: creation, duplicates, list, card, notes, statuses | Specified (AC-2.1–AC-2.38) |
| 3 | Schedule: lessons, series, rescheduling, attendance | Specified |
| 4 | Payments and packages | Specified |
| 5 | Home screen and "close the day" | Specified |
| 6 | Message templates and Telegram bot | Specified |
| 7 | Groups (P1) | Planned |
| 8 | Online booking (P1) | Planned |

The scenario files are maintained under `docs/specs/` on the [scenario branch](https://github.com/youngkkid/ProjectOfDreamWithMyB1Mate/tree/scenario/docs/specs).

## First pilot workflow

1. An admin invites a specialist by email.
2. The specialist opens the invitation, accepts the terms, and sets up their profession and services.
3. The specialist adds a client and sets up a recurring schedule.
4. The specialist sends a confirmation from a template, marks lessons as done, and records payments.
5. The specialist checks the home screen for today's lessons and money owed.

## Visual prototype stack

The first visual prototype uses **Next.js**, **TypeScript**, and **Tailwind CSS** with demo data. **shadcn/ui** is a candidate for interactive components.

### Run the visual prototype locally

Verified with Node.js 24.23.0 and npm 11.21.3. From the repository root, run:

```sh
npm ci
npm run dev
```

Open [Уклад](http://127.0.0.1:3000). Use any example email and follow «Открыть ссылку для входа · демо», or choose «Открыть приглашение». The invitation also links to «Приглашение устарело» for the renewal flow.

The dashboard, calendar, and client list start empty in a fresh browser session. Select «Добавить демоданные» to load the shared records. Changes survive reloads in the same tab. On the dashboard, select 17 December to close a four-lesson day or 16 December for the nine-lesson variant. To try both payment flows, open a client card and use «Внести оплату» or «Ещё» → «Продать пакет».

The prototype uses local demo state for sign-in, notifications and payments. See the [design reference](https://claude.ai/artifact/8cXNPY9G4fL1Tr9EWLwJAe#artboard-6d7fc2a70da8) and the [verification and acceptance criteria](docs/prototype-verification.md).

Run the project checks with:

```sh
npm run lint
npm run typecheck
npm run build
```

### Share the prototype on a local network

The person hosting the preview can unpack the source on their own computer and run the following from the folder containing `package.json`:

```sh
npm ci
npm run build
npm exec -- next start --hostname 0.0.0.0 --port 3000
```

On the host computer, open <http://127.0.0.1:3000>. Other devices on its network use the host's local IP, for example `http://192.168.1.42:3000`. Keep the server running and allow incoming connections on a trusted local network if the firewall prompts. Each browser tab has its own demo state.

## Proposed stack

The options below are proposals for the full application. See [Open questions](#open-questions) for the hosting and sign-in decisions.

| Layer | Technology |
| --- | --- |
| Server API | Next.js with TypeScript |
| Database and authentication | Supabase Postgres and Supabase Auth |
| Invitation and sign-in email, specialist reminders | Resend |
| Client messaging | Telegram Bot API with `/start` links for opt-in and account linking |
| Scheduled reminders | Supabase Cron and a Postgres jobs table |
| Hosting and workflow tests | Vercel and Playwright |

## Beta success metrics

Starting estimates; confirm before launch.

| Metric | Measure | Target |
| --- | --- | --- |
| Activation | 5+ clients and a week of schedule within the first 3 days | 60% of testers |
| Habit | In week 3, marks past lessons on 3+ days a week | 40% |
| Willingness to pay | Agrees to a token prepayment or pre-order after a month | 3+ testers |

## Open questions

- **Hosting and personal data law (152-ФЗ).** Client data, including data about minors, must be stored on servers in Russia. Supabase and Vercel host data outside Russia, so the proposed stack needs a decision: Russian hosting for the database and app, or a different setup.
- **Sign-in implementation.** Whether Supabase Auth magic links can support the "press a button to sign in" protection against email scanners, or whether sign-in should be custom.
- **Email delivery.** Which provider delivers reliably to Russian mailboxes; the sending domain needs SPF, DKIM, and DMARC.
- **Legal texts.** Privacy policy and terms of use, including the clause that the specialist is responsible for client consent (and parental consent for minors). Prepare with a lawyer or a vetted template.
- **Beta cohort.** Whether trainers join the beta from day one or once group lessons ship.
