# Mini CRM: Scenarios and MVP

Nov 30, 2026 · @Nikita

## Scope decisions

Уклад is an invite-only web app for self-employed tutors, trainers, and mentors. It covers regular lessons, client records and manual payment tracking, with group lessons and public booking phased into P1. Specialists who store sensitive client information, such as psychologists, are outside the current audience.

| Resolution | It was the first version. | Stallo |
| --- | --- | --- |
| nisha | Not selected. | All three at once; the differences are closed by setting up services, not individual modes |
| Regular recordings | No. | Series of classes according to the rule (days of the week, time, before the date or N times) |
| Who pays? | One contact in the card. | Apprentice + contact person (parent/payer) |
| Groups | No. | Group lesson: one entry, several participants, a visit and payment for each |
| Online recording | No. | Public page of a specialist with free windows |
| Payment. | Status for each meeting | Meeting or Package "N classes" with deduction and balance |
| Cheques "My Tax" | No. | v2; in MVP - the mark "check knocked out" from the payment |
| Main screen screen | Tape of the day + pie chart | Today/Tomorrow + the amount "I owe" and the list of debtors; plus a calendar for the week |

One principle for everything: a specialist spends no more than 2-3 touches on recording or marking a payment, otherwise he will return to notes.

## Data model

The main change: the visit and payment live not in the record, but in the "Participation" (record × client). So the same model works for individual and group classes: in an individual lesson, just one participation.

| Essence | Key fields | Links |
| --- | --- | --- |
| Specialist | name, profession, time zone, working hours, address of the record page | owns everything. |
| Service | name, duration, price, format (individual/group up to N people), online/offline, "available for online recording" | recorder |
| Client (student) | name, phone, Telegram, note, tags, status (active/pause/archive) | up to one contact person, participations, packages |
| Contact person | Name, role (mom, dad, company), phone, Telegram, flags "pays" and "receives reminders" | client-bound |
| Group | name, service, composition | clients; source of the series |
| Series | rule (days, time), start date, end (date / N times / indefinite) | client or group + service; generates records |
| Booking (lesson) | Date and time, duration, service, price, meeting status, source (manual, series, or online booking) | Optional series and participant records |
| Participation | Visit (expected / came / did not come / canceled), payment status, price for this customer | × client record; package deduction or payment |
| Package (subscription) | service, N classes, price, expiration date (optional), balance | client; payment; deductions from participation |
| Payment. | amount, date, method, comment, check knocked out (yes/no) | for participation or for a package; from a customer or contact person |

Rules for package deduction:

- Completed lessons and billable no-shows or late cancellations can consume a package session. Early cancellations, cancellations by the specialist and rescheduling do not consume sessions.
- Use an eligible package for the same service before charging money. See scenario 4 for eligibility, ordering, and reversals.
- One remaining session prompts renewal. After a package is exhausted, use another eligible package if available or settle the next billable lesson against the client’s balance.

## Key scenarios

The following examples illustrate the workflow. The [six numbered specifications](README.md) define the requirements and release priorities.

### 1. First entry (any niche)

1. Receives an invitation letter with a unique link and enters without a password; then he will also enter the link from the letter.
2. Selects a profession and continues with Next. The choice sets the interface vocabulary and suggested services.
3. Saves at least one service with a name, duration and price. Individual and group formats are available for service configuration.
4. Indicates working hours (you can skip - you need only for online recording).
5. Optionally chooses a specialist digest channel. The home dashboard starts with zero totals and a setup checklist (AC-1.49–AC-1.53).

### 2. New student with regular classes (specialist)

1. "+ Client": student name; tick "communication through another person" → mom's name and phone number, marked "pays" and "receives reminders."
2. In the same form or immediately after: "Schedule" → service "Mathematics, 60 min", watts and watts at 18:00, from December 1, indefinitely.
3. The lessons appear in the weekly calendar. If a slot overlaps another lesson, show a warning before saving.
4. The “Send Confirmation” button → is a ready-made text for mom with the → “Copy” or “Open in Telegram” schedule.

### 3. Postponement of one class in the series

1. Opens the class in the → calendar "Transfer".
2. Ask whether to change “This lesson only” or “This and following lessons”.
3. Update the existing lesson and record the time change in its history (AC-3.31).
4. Offer to send a template “Transfer Message”.

### 4. Sale of a season ticket (coach; mentor - a package of sessions)

1. → client record "Sell package" → service, 8 classes, 12,000 ₽, period of 2 months.
2. Immediately notes the payment (full or partial) or leaves "waiting for payment."
3. After each class, the "come" mark debits one class; the card shows "5 out of 8 left, until January 31."
4. There are 1 → left on the home dashboard appears “Propose an extension” with a message template.

### 5. Group lesson (coach)

1. Creates a group "Morning functional": service for up to 10 people, composition, schedule PN / sr / pt at 8:00.
2. After class opens his → lineup list, all marked "come" → removes the mark from missing → "Save".
3. Each participant debits the lesson from his package; who does not have a package, the participation falls into the “not paid”.
4. One-time guests can be added to a particular class without changing the composition of the group.

### 6. The client is recorded by the link himself (mentor, tutor - trial)

1. The specialist inserts a link in the bio or sends in correspondence.
2. The customer sees services marked "available for online recording", chooses a day and a free window (working hours minus busy).
3. Enters the name, phone, Telegram, consents to the processing of data → "Register".
4. The record is created with the status of “planned”; the client is on the phone or a new one is created with the tag “record by link”.
5. The specialist receives a notification and can confirm or cancel.

### 7. Closing the day

1. On the main screen, the “Tag the past” block: classes where time has run out, and the status is not marked.
2. For each eligible lesson, mark the outcome and record a payment when applicable (AC-5.31–AC-5.34).
3. Unpaid participation goes to the “I owe” block.

### 8. Remind me of the payment

1. Main screen: "I owe 7,500 ₽" → list by client (amount, how many classes, from what date).
2. “Remind” → template with the amount and dates addressed to the payer → to copy / open in Telegram.
3. When the money arrived: "Claim the payment" → the amount is distributed to the oldest unpaid classes.

### 9. Morning Reminder to the Specialist

1. At the selected time, the bot in the Telegram (or letter) sends: classes today, who has not confirmed, the amount of debt, ending packages.
2. The link in the message leads to the main screen.

## MVP scope

P0 - without this beta does not start; P1 - is included in the MVP, but can arrive 2-3 weeks after the start of the test.

| Module | What's in | Priority |
| --- | --- | --- |
| Clients. | List with search and filter by tag/status; card: contacts, contact person, note, schedule, packages, lesson history and payments, balance (debt / balance) | P0 |
| Services | List of services with price, duration, format; workpieces for the profession | P0 |
| Schedule | Single entry, series, transfer "this / this and the next", cancellation, warning of crossing; types of "day" and "week" | P0 |
| Groups | Composition, series for the group, visiting mark list, one-time guest | P1 |
| Payments and packages | Payment mark (amount, date, method, comment, "check knocked out"); package sale, auto-write, balance; distribution of one payment for several classes | P0 |
| Main screen screen | Today/Tomorrow, "Tag past", "I should", ending packages, new entries by link | P0 |
| Finance | Monthly totals and client balances are P0. The release scope of a standalone Payments area remains open. | P0 basics |
| Message templates | Confirmation, reminder, rescheduling, cancellation, payment, and package renewal. Supports variables {имя}, {дата}, and {сумма}, editing, and the “Copy” and “Open in Telegram” actions. | P0 |
| Reminders to the specialist | Morning report by bot in Telegram or letter; notification of the record by link | P0 |
| Customer reminders | Self-sending 24 and 2 hours – only to those who connected the bot; the “confirm” button changes the status of the meeting | P1 |
| Online recording | Public page: name, photo, services, free windows for 2 weeks in advance, form with consent to data processing; minimum time before recording | P1 |
| onboarding | Occupation, services, working hours; everything changes later in settings | P0 |
| Admin panel | List of testers (name, surname, mail), status of invitation, re-sending of letter, deletion; date of last entry | P0 |

### Statuses

Lesson status and participant status are separate. A no-show is a status of an individual participant. In a group, some can attend while others are absent.

- **Occupation:**scheduled → confirmed → has passed; or postponed/cancelled.
- **Participation (Visit):**expected → came / did not come / canceled.
- **Participation (payment):**not paid/partially/paid/package/refund. “Expected payment” and “not paid” from the first version are combined: for a specialist, the difference is not visible, and the debt is determined by whether the lesson has passed.
- **Packet:**is active/expired (1)/exhausted/expired.

## Screens and navigation

The desktop menu follows AC-5.28. Lesson, client, and payment details preserve the current calendar or list context in a side panel.

The home dashboard combines a short task list with the summary statistics and comparison indicators in AC-5.29. The separate Payments area follows the open release decision in the index.

## Out of scope for the MVP

Everything below is deliberately postponed to release the beta faster; we return at the request of the testers.

| Function | When | What we're pawning now |
| --- | --- | --- |
| Checks through "My Tax" | v2 | Field "check knocked out" of payment; list of payments without a check in finance |
| Acceptance of payment online (SBP, acquiring) | v2+ | Payment method as a directory, not a text |
| Mobile application | v2+ | Web adaptive: main, calendar for the day and “close the day” should work from the phone |
| Sync with Google/Yandex Calendar | v2 | Store time in UTC + specialist time zone |
| Import of customers from the table | After MVP | — |
| Multiple specialists in one account (studio, school) | We don't. | Data is tied to the account, not to the user – so as not to close the door |
| Personal account of the client (history, balance of the package) | v2 | Before that, the remainder falls into the “extension” pattern. |
| Homework, training programs, files | We don't. | Note to the class closes the basic need |
| Full auto-sending to customers without a bot (SMS, WhatsApp, MAX) | v2+ | Delivery Channel as a field at the contact |

## Risks, questions and verification

Since there was no interview, the study will be the beta itself: each tester is onboarded on a call with you, and this call is the interview. Your Respondent Card is suitable for this without change.

### How to know if MVP is working

| Metrica. | How do we think? | Target for beta |
| --- | --- | --- |
| Activation. | ≥ added 5 customers and a weekly schedule for the first 3 days | ≥ 60% of testers |
| Habit | In week 3, marks past lessons on at least 3 days per week | ≥ 40% |
| Money. | Payment in the product, not in the table next to it | We'll call you in a month. |
| Willingness to pay | After a month, agreed to a symbolic prepayment or pre-order | ≥ 3 people |

Thresholds are the starting estimate; correct before launch, the main thing is to fix them in advance.

### Risks.

- **Recurring series.** Rescheduling this and following lessons, handling time zones, and supporting open-ended series are the most complex backend work. A simpler approach is to generate lessons eight weeks ahead and extend the schedule with a background job.
- **Beta cohort.** The product covers tutors, trainers, and mentors. Whether the first beta cohort includes trainers before group lessons ship remains open.
- **152-FZ.**Customer data (including children) → servers in the Russian Federation, processing policy, consent on the record page, notification of Roskomnadzor. Hosting is chosen with this in mind immediately.
- **Messaging apps.** All automated client messaging relies on Telegram. Ask beta testers which apps they actually use to communicate with clients.

## Sources and scope decisions

[Published UI artboards](https://claude.ai/artifact/8cXNPY9G4fL1Tr9EWLwJAe#artboard-6d7fc2a70da8) · [Design system reference](https://claude.ai/artifact/Ga5w1Ge9MW5rAQ54XhzBe5)

The application is **Уклад** (Uklad). Use the selected B mark “Укладка” for the app icon: a rounded graphite tile with three aligned horizontal strokes in mint, with lower opacity for the two upper strokes. The two branding artboards are reference material. Use the actual UI artboards for screen appearance and the numbered scenarios for behavior.

The P0 working scope includes individual scheduling, manual payments and prepaid packages, simple balances and monthly totals, the home dashboard and close-day flow, message templates, and a specialist digest. P1 includes groups, public booking, and automatic client lesson reminders. Service configuration can offer the group format in P0 while scheduling and managing multiple participants remains P1. The breadth of the dedicated Payments area remains open.

One contact person per client is supported in the MVP. Attendance and billability belong to each participant. Use Scenario 4 for package eligibility and charging. Keep one-off lessons and recurring lessons on the same core data model.

## Design rules from 2 December

- Mint marks the primary action and active navigation. Graphite marks selected controls. Use `accent-faint` for selected cards, `accent-muted` for historical chart values, and the warning surface for attention items. The [design tokens](../../design/tokens.css) define the values.
- Page cards use flat surfaces. Overlays can use a shadow. Lesson, payment and package panels sit on the right without dimming the page. “Close the day” is a centered modal with a dimmed background.
- Use badges for status and an overflow menu for row actions. Keep one primary action and at most a few secondary actions.
- The desktop reference is 1440 × 900 with a fixed navigation rail, with a desktop layout from 1280 px. Preserve the responsive states specified in the scenarios.

A month view as a workload heat map remains a future idea. The place field already accepts an address or a call link. See AC-3.44 for the confirmed location treatment.

## Design refinements from 4 December

Use the [design system](../../design/README.md), [state reference](../../design/boards/States.png), and [screen comparisons](../design-sync.md). The name is «Уклад» in the product and Uklad in Latin script. The right-aligned strokes of «Укладка» grow from top to bottom, with 33%, 67%, and 100% accent opacity. On the splash they extend from the right edge, with reduced motion respected. Use the same mark on the digest QR.

Use token-based hover, pressed, keyboard focus, selected, and disabled styles. For saves, preserve button width and prevent duplicate submission. Give field errors a recovery hint, keep focus visible, and make each empty state explain the next available action. Use layout-shaped skeletons for slower loads. Offline queuing for attendance and payments affects persisted data and remains a separate engineering decision.

At widths up to 600 px use the [mobile reference](../../design/README.md#телефон-адаптив-до-600-px). Navigation is at the bottom, calendar defaults to Day, and contextual panels open as bottom sheets. On desktop, contextual panels keep the workspace available and Close day uses a modal. The separate Payments destination follows the release decision in the [specification index](README.md).
