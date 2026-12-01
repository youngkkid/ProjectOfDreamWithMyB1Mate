# Mini CRM: Scenarios and MVP

Nov 30, 2026 · @Nikita

## Scope decisions

MVP is a web version for self-employed tutors, coaches and mentors: a schedule with regular and group classes, an online record by link, accounting for fees for a meeting and packages. No interviews were conducted, so the hypotheses that we test on the first testers are lower.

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
| Client (student) | name, phone, Telegram, note, tags, status (active/pause/archive) | 0–2 contact persons, participations, packages |
| Contact person | Name, role (mom, dad, company), phone, Telegram, flags "pays" and "receives reminders" | client-bound |
| Group | name, service, composition | clients; source of the series |
| Series | rule (days, time), start date, end (date / N times / indefinite) | client or group + service; generates records |
| Booking (lesson) | Date and time, duration, service, price, meeting status, source (manual, series, or online booking) | Optional series and participant records |
| Participation | Visit (expected / came / did not come / canceled), payment status, price for this customer | × client record; package deduction or payment |
| Package (subscription) | service, N classes, price, expiration date (optional), balance | client; payment; deductions from participation |
| Payment. | amount, date, method, comment, check knocked out (yes/no) | for participation or for a package; from a customer or contact person |

Rules for package deduction:

- "Come" and "not come" write off the lesson; "canceled" - no. Late cancellation is decided by the manual "write off" switch.
- If the client has an active package for this service, participation is automatically debited from him and is considered paid.
- The remaining 1 → lesson reminds the specialist to "offer an extension." The remainder of 0 → following participations become "unpaid".

## Key scenarios

Nine scenarios cover a week of professional work. Scenarios 1, 2, 4, and 7 are the minimum without which a product cannot be used; we make them and test them first.

### 1. First entry (any niche)

1. Receives an invitation letter with a unique link and enters without a password; then he will also enter the link from the letter.
2. Chooses a profession: tutor / coach / mentor / other. It depends on the prompts and words in the interface ("student" or "client").
3. Adds 1-3 services from workpieces for the profession: name, duration, price, individually or group.
4. Indicates working hours (you can skip - you need only for online recording).
5. It is placed on an empty main screen with one action: “Add the first client”.

### 2. New student with regular classes (specialist)

1. "+ Client": student name; tick "communication through another person" → mom's name and phone number, marked "pays" and "receives reminders."
2. In the same form or immediately after: "Schedule" → service "Mathematics, 60 min", watts and watts at 18:00, from December 1, indefinitely.
3. The lessons appear in the weekly calendar. If a slot overlaps another lesson, show a warning before saving.
4. The “Send Confirmation” button → is a ready-made text for mom with the → “Copy” or “Open in Telegram” schedule.

### 3. Postponement of one class in the series

1. Opens the class in the → calendar "Transfer".
2. Ask whether to change “This lesson only” or “This and following lessons”.
3. Choose a new time. The old lesson is marked “Rescheduled” and links to the new one, preserving the rescheduling history.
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
2. Each has two buttons right in the list: "Past" and "Didn't come"; for one-time payment - checkbox "paid" with a false amount.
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
| Finance. | Earned in a month (received / expected), customer debts, payment list with filter | P1 |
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

There are five sections in the menu plus a global + Create button available from any screen: it closes the three most frequent actions in one click. Class, customer and payment cards are opened by the panel on the right so as not to lose the context of the calendar or list.

> Screen map · 5 partitions + 2 individual inputs – in the source document “Mini CRM: Scenarios and MVP”.

The main one is a to-do list, not an analytics: each block contains an action button (mark, remind, extend), and an empty block is hidden. The charts live in "Finance."

## Out of scope for the MVP

Everything below is deliberately postponed to release the beta faster; we return at the request of the testers.

| Function | When | What we're pawning now |
| --- | --- | --- |
| Checks through "My Tax" | v2 | Field "check knocked out" of payment; list of payments without a check in finance |
| Acceptance of payment online (SBP, acquiring) | v2+ | Payment method as a directory, not a text |
| Mobile application | v2+ | Web adaptive: main, calendar for the day and “close the day” should work from the phone |
| Sync with Google/Yandex Calendar | v2 | Store time in UTC + specialist time zone |
| Import of customers from the table | P1 after the start of beta | — |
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
- **Scope.** Groups, packages, and online booking double the MVP scope. This is why the overview classifies them as P1. The beta could start with tutors and mentors teaching one-on-one, with trainers joining when group lessons are available.
- **152-FZ.**Customer data (including children) → servers in the Russian Federation, processing policy, consent on the record page, notification of Roskomnadzor. Hosting is chosen with this in mind immediately.
- **Messaging apps.** All automated client messaging relies on Telegram. Ask beta testers which apps they actually use to communicate with clients.
