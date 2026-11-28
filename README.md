# Client and Booking Manager

An invite-only web app for independent specialists who manage client details, appointments, and payments across chats, notes, and spreadsheets. The MVP brings that work into one place and gives specialists a daily view of upcoming meetings and outstanding payments.

**Project status:** MVP planning. The features and stack below describe the proposed build. See the [Figma brief](https://www.figma.com/design/Ys8EhoUAdMxDfj3uNq3YQB/Untitled?node-id=21-9).

## MVP features

| Area | Planned functionality |
| --- | --- |
| Client records | Keep a name, phone number, Telegram username and connection status, notes, and tags. See meeting and payment history on the client card. |
| Bookings | Record the client, date and time, duration, service, agreed price, and meeting status. Track scheduled, confirmed, completed, rescheduled, cancelled, and no-show appointments. |
| Payment tracking | Record payments and refunds manually with an amount, date, method, and optional note. Show unpaid, awaiting payment, partially paid, paid, and refunded statuses, with a chart, a text breakdown, and an orders list. |
| Specialist reminders | Flag tomorrow's appointments, outstanding payments, missing confirmations, and reschedules through one automated channel for the pilot. |
| Client messages | Provide copy-ready templates for booking confirmations, reminders, reschedules, and payment follow-ups. Clients who start and link the Telegram bot can receive booking confirmations, reminders 24 and 2 hours before a meeting, reschedule notices, and cancellation notices. |
| Daily dashboard | Show today's and tomorrow's meetings, outstanding payments, and recent changes. |
| Tester administration | Add invited testers by name and email, send or resend unique registration links, and revoke tester access. |
| Onboarding | Collect the specialist's profession and services with prices. Let specialists edit their details and services in the app. |

## Proposed stack

| Layer | Technology |
| --- | --- |
| Web app and API | Next.js with TypeScript |
| Database and authentication | Supabase Postgres and Supabase Auth |
| Invitation email and specialist reminders | Resend |
| Client messaging | Telegram Bot API with `/start` links for opt-in and account linking |
| Scheduled reminders | Supabase Cron and a Postgres jobs table |
| Hosting and workflow tests | Vercel and Playwright |

## First pilot workflow

1. An admin invites a specialist by email.
2. The specialist accepts the invitation and sets up their profession and services.
3. The specialist adds a client, books a meeting, and copies a confirmation message.
4. The specialist records a payment and checks appointments and outstanding balances on the dashboard.

Once that workflow works end to end, add opt-in Telegram delivery. Test reschedules and cancellations against queued reminders, and preserve the price and duration agreed when a booking was made.

Two details to settle before implementation are whether a payment applies to one meeting or to a purchase covering several meetings, and what happens to an existing account when its tester access is revoked.
