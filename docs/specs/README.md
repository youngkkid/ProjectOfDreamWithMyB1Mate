# Уклад MVP specification

This directory on `develop` is the current implementation specification. Start with the [product overview](00-overview.md). It incorporates the [six English baseline scenarios](https://github.com/youngkkid/ProjectOfDreamWithMyB1Mate/tree/5eba2dd4f4384127c61d013b505c2962fbd013bc/docs/specs), the [December 2 design decisions](https://github.com/youngkkid/ProjectOfDreamWithMyB1Mate/tree/f9bebaf4a57fa3b8ed6932bdc8b46a9f098cf949/docs/specs), and the [confirmed project decisions](https://github.com/youngkkid/ProjectOfDreamWithMyB1Mate/blob/18e5fcc61ce5272044de73fbb25484066e7f0d60/README.md). The [prototype code](https://github.com/youngkkid/ProjectOfDreamWithMyB1Mate/tree/d975817c2011307adaf27530d2d6f043dca4e7af/app) and [historical verification report](../prototype-verification.md) provide evidence of demo behavior. The [published artboards](https://claude.ai/artifact/8cXNPY9G4fL1Tr9EWLwJAe#artboard-6d7fc2a70da8) are the visual reference.

| # | Scenario | Acceptance criteria |
| --- | --- | --- |
| 1 | [First sign-in, invitations and onboarding](01-first-login.md) | AC-1.1–AC-1.53 |
| 2 | [Client list, card and notes](02-client-card.md) | AC-2.1–AC-2.38 |
| 3 | [Scheduling, recurrence and attendance](03-schedule.md) | AC-3.1–AC-3.49 |
| 4 | [Payments, balances and packages](04-payments-packages.md) | AC-4.1–AC-4.48 |
| 5 | [Home and close day](05-home-close-day.md) | AC-5.1–AC-5.34 |
| 6 | [Message templates and Telegram](06-templates-telegram.md) | AC-6.1–AC-6.31 |

The [first server milestone](01-first-login.md#first-server-milestone) covers invitation, sign-in, and saving and reloading the first service. It uses a subset of Scenario 1.

## Release scope

- **P0, before the beta.** Invitations and passwordless sign-in, onboarding and services, client records, individual and recurring lessons, attendance, manual payments and packages, balances and basic monthly totals, Home and Close day, client message templates, and the specialist’s digest.
- **P1, during the MVP beta.** Group scheduling and participant management, public booking, and automatic 24-hour and 2-hour client reminders. P0 service configuration can already offer a group format.
- **After MVP.** Online payments, tax receipt integration, native mobile apps, calendar sync, client import, multi-specialist accounts, homework and files. P0 records whether a receipt was issued.
- **Payments navigation.** The December sidebar includes Payments. P0 includes the underlying payment and balance workflows. The release scope of the dedicated screen is open.

## Open decisions

| Question | Implementation affected |
| --- | --- |
| Should the late charge toggle start on as shown in the December artboard, or follow the source policy with a default of off? Are the threshold and policies per service or per workspace? | Cancellation panel, settings, close-day prefill and any resulting deduction or debt (AC-3.43, AC-4.30–AC-4.32). |
| Which Payments tabs ship with P0 and which are later? | Sidebar and home links, Debtors, All Payments and Summary (AC-4.34–AC-4.37, AC-5.28–AC-5.29). |
| Should the December package checkout accept a partial payment directly? The earlier model supports partial payment and the new UI specifies Paid now or Pay later. | Package sale form and amount validation (AC-4.20, AC-4.47–AC-4.48). |
| Should payments and package amounts follow the service price storage unit? | Ledger, refunds, templates and conversions in scenarios 3–4. Service prices use integer kopecks. |
| When can a specialist close today, and when do quick marks become available? The original close-day criteria gate the primary button until the last lesson ends. The December artboards show future lessons and the demo opens earlier. | Dashboard entry points and eligibility/time-zone tests (AC-5.10, AC-5.15–AC-5.16). |
| Should the client-note reminder be in the card header or above the timeline, and how many entries load in the first page? | Client details layout and timeline pagination (AC-2.27–AC-2.29). |
| Which loading animation should accompany the approved B app mark? | First-load splash, motion design, and the asset used on the QR tile (AC-1.39, AC-1.49). |
| Which Telegram capabilities beyond templates and the specialist digest are beta requirements? Client reminders are P1. | Per-lesson automatic sending, account linking and confirmation transitions (scenario 6). |
| Will trainers join the first beta cohort or wait for group scheduling? | Invitations and pilot readiness. |

The earlier full-application proposals were a Next.js API, Supabase Postgres and Auth, Resend for email, Supabase Cron with a Postgres jobs table, Vercel for hosting, and Playwright for workflow checks. Hosting, email provider selection and data location remain open. The existing frontend stack and standalone Telegram Bot API demo are already in use.

### First server milestone dependencies

The invite-only, passwordless email flow is confirmed: seven-day invitations, single-use 15-minute sign-in links, explicit POST redemption, and 30-day sessions. Scenario 1 specifies the session cookie attributes, token storage and delivery logging. The milestone uses PostgreSQL, versioned SQL migrations via `node-pg-migrate`, service prices in integer kopecks with whole-ruble input, application-owned link redemption and sessions, and a session-protected operator form at `/operator/invitations`.

| Decision still open | Effect on the first server milestone |
| --- | --- |
| Email provider and verified sending domain | Needed to send to a real test mailbox and check delivery of invitations and sign-in links, sender DNS, and provider message status. The controlled SMTP inbox exercises the application flow while this is pending. |
| Hosting and approved HTTPS test origin | Needed for links opened outside the developer's machine, Secure cookie checks on the shared stand, and the project's data location requirements before using real specialist data. |
| Approved Terms and Privacy versions | Needed for real invitations and recorded consent. Use test data and clearly marked test text only in an isolated verification environment until the real versions are approved. |

## Prototype differences

| Area | Integrated demo | MVP requirement |
| --- | --- | --- |
| Sign-in and onboarding | Uses local demo links and browser state. The demo login offers a sample invitation, shows an extra step label, uses priced presets and simulates bot connection. | Durable sessions, beta requests and invitation delivery, blank preset prices, retention of edited services, and a connectable QR (AC-1.17–AC-1.20, AC-1.26–AC-1.31, AC-1.41–AC-1.49). |
| Client card and scheduling | Card reminder appears above the timeline, which initially shows five rows. Canceled lessons are hidden until toggled. Late cancellation starts uncharged and the UI has no service-level settings. | Keep the calendar visibility toggle (AC-3.19). Implement durable lesson creation and series behavior. Decide the reminder position and list size above. |
| Packages and payments | Client panels support demo payments and package sales. Payments in the sidebar is disabled. The debt option starts unchecked and local package deduction matches by client and date without checking the service (AC-4.23, AC-4.48). | Preserve transactional allocation, precise eligibility, refunds, expiry, negative-balance behavior and reversal. The release scope of the standalone area is open (scenario 4). |
| Home and close day | The empty demo shows a static 0 of 3 checklist without stat tiles. Seeding hides the checklist, and the third action is a placeholder. Close day can open before the original primary-button gate and records payment with an inline switch instead of opening the payment panel. The monthly card uses a previous-month amount. | Keep the checklist with zero statistics, use a client Telegram invitation as the third milestone, and apply the December navigation, comparison badge and row-payment rules (AC-1.50–AC-1.53, AC-5.28–AC-5.34). Decide close-day timing as above. |
| Telegram | The standalone bot responds to three commands. The web prototype has a local connection step. | Implement matching, delivery and scheduling for each release phase. See scenario 6. |
