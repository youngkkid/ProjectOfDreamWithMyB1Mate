# Scenario 5 – “Close the Day”

The goal is to open the app and in 5 seconds understand what today, who should and what needs attention, and at the end of the day mark all the lessons and payment in one minute.

## Decisions

| Question | Resolution |
| --- | --- |
| Platform | First, the desktop web. Adaptive and mobile version – a separate sprint after MVP screens |
| Structure major | Menu left; top statistics; center "Today" with the timeline of the week; below "Requires attention" |
| Statistics | Four tiles: received in a month, must, lessons in a week, active customers. Click leads to section |
| New user | No lessons yet - instead of blocks checklist onboarding |
| Close the day | A list of today's lessons without a mark, all by default "Past"; exceptions are correct, one "Done" button, then the result |
| Payment at closing | In the lesson line, the “Payed” switch, the amount is substituted from the lesson price |
| When the button is visible | After the end of the last lesson of the day; before that - in the menu "..." |
| Past unlearned lessons | They are in need of attention, they are closed with a pack. |
| Automark | Nope. In the evening reminder in Telegram, by default at 21:00; sending - scenario 6 |

## Home dashboard layout

> The scheme “main on the desktop · 4 zones” – in the original document “Mini CRM: Scenarios and MVP”.

The numbers on the diagram are an example. The width of the workspace is designed for screens from 1280 px, at 1024 px everything fits without horizontal scrolling.

## Statistics

Four tiles in a row, each with a name, a large digit and a short signature:

1. **Received this month** — payments minus refunds since the first day of the month. Show the prior month below, e.g. “₽61,000 in November”. Open Payments → Summary on click.
2. **Total owed** — the outstanding balance across clients. Show a caption such as “7 clients”. Open Payments → Debtors on click.
3. **Week Lessons**– “12 of 18”: conducted from all lessons of the current week (Mon-Sun). Click, calendar.
4. **Active clients of**are not in the archive and with a lesson in the last 30 days or in the future. Click is a list of customers.

## Today.

- The headline is “Today, Tuesday, December 1st”, on the right of the buttons “Close the day” (when available) and “+ Lesson”.
- **Week strip** — show all seven days of the current week with lesson counts and highlight today. Clicking a day shows its lessons in the same section. “Today” returns to the current day. Arrows move between weeks, and “Open calendar” opens the full calendar.
- **Lessons of the day**on time: time, client, service, status badge. The lesson marked has a payment icon: paid, debt or "out of the package".
- **Quick action**at an unmarked lesson that has already begun: "Past", "No Appearance", "Cancel". The first two mark immediately and show a toast with "Cancel" for 5 seconds; "Cancel" opens the cancellation modal from scenario 3.
- Future lessons have no quick action - transfer and cancel through the lesson details.
- Clicking on the line opens the lesson details (Scenario 3).
- Empty day: “Today there are no lessons” and the button “Set a lesson”.

## Needs attention

Three groups, each hidden if empty. If everything is empty, instead of a block, the line “Everything is fine.”

1. **Unmarked lessons** lists past lessons from earlier days with no attendance recorded. Show the count and a “Close” button that opens the day-closing screen with the lessons grouped by day.
2. **Debtors**- the five largest debts, the link "All debtors".
3. **Packages end with**– 1 lesson or 3 days or less is left; the “Sell New” button.

In each group up to 5 lines, then a link to the full list.

## Close the day

1. The “Close the day” button opens a centered modal with the date and lesson count (AC-5.30).
2. It features today’s unmarked lessons: time, client, service and **outcome switch Past/No-Show/Cancel**, default “Past.”
3. Show “From package · 3 remaining” for a package or “Uses prepaid credit” when credit covers the lesson. When money is due, show “Record payment” on that row with the lesson amount and last payment method prefilled (AC-5.32).
4. Use the no-show billing setting with a manual override. For cancellations choose client with advance notice, client with late notice, or specialist. Only a late client cancellation can be billable (AC-3.43, AC-4.30).
5. Collapse lessons already marked today into a row such as “Already marked: 2”.
6. Save the batch atomically. Show total accrued, covered and awaiting payment (AC-5.20, AC-5.33). Attendance corrections remain available in lesson details.

For past unmarked lessons, the same screen opens, but the lessons are grouped by day, the old days are curled up, each group has “Everyone is gone.”

**Reminder.**In the notification settings - "Reminder to close the day" (on) and time (21:00). A reminder goes away once a day, only if today there are lessons without a mark and Telegram is connected. The text itself and the sending is scenario 6.

## New user

Show zero-valued dashboard statistics alongside the three-item setup checklist. Mark the first client, schedule and client Telegram invitation as they occur. Keep the checklist until all three are complete (AC-1.50–AC-1.53).

## Edge cases

| Situation | Behavior |
| --- | --- |
| Lesson's on right now. | In Today, the badge “goes”; it does not fall into the closing of the day until it is over. |
| Boundaries of day and week | By user time zone |
| Lesson added retroactively after the close of the day | Gets into "Lessons Without a Mark" |
| The specialist clears a pending row payment | Save the attendance outcome without creating that payment. |
| The amount of payment is more than the lesson price | Allowed, the remainder becomes an advance |
| A client owes a debt. | Under the sum of the hint "₽ 4,000 debt"; you can deposit more lesson price to close the debt |
| The day was closed twice (two tabs, double click) | Repeated deductions and no payments: idempotence of scenario 4 and form key |
| "Past" was put by mistake. | Corrected in the lesson details, the deduction is canceled |
| The month didn't close the days | The screen groupes lessons by day, the old ones are folded, "Everybody passed" into a group. |
| There's no lesson. | Checklist of the new user |

## Implementation notes for agents

The main one collects 2-4 scenario data, there are no new tables. The main screen is a desktop from 1280 px; mobile layout is not included in this sprint.

### Data model

- **`workspace_settings`**— add `close_day_reminder_enabled bool default true`, `close_day_reminder_time time default '21:00'`, `close_day_reminder_last_sent_on date null`.
- **`payments`**- Add `idempotency_key text null`, unique `(workspace_id, idempotency_key)`.

### Logic

- `getDashboard(workspaceId, today, tz)` → `{ stats, weekStrip, dayLessons, attention }`. Use one loader, query in parallel, and bypass caching.
- `getUnmarked(range)` returns lessons whose `ends_at` is before now and that have unmarked attendance and have not been canceled.
- `isCloseDayAvailable(today)` is true if today has unmarked lessons and the last lesson of the day has ended.
- Each item in `closeDay(items[])` has `participantId`, an outcome (`attended`, `no_show`, `cancelled_client_early`, `cancelled_client_late`, or `cancelled_me`), `billable?`, and `payment? { amount, method, idempotencyKey }`. In one transaction, mark attendance using the Scenario 3 functions, call `settleParticipant` from Scenario 4, and create payments. Return the result. Roll back all changes on failure.
- `quickMark(participantId, outcome)` applies the same operation to one row from the home dashboard.
- Every five minutes, the reminder job finds workspaces where local time is past `close_day_reminder_time`, today has unmarked lessons, and `last_sent_on` does not match today. It queues a message using Scenario 6 and records the date.

### Routes

| Route. | What? |
| --- | --- |
| `/` | Mainstream |
| `/close-day?date=YYYY-MM-DD` | Closing of the day; without `date` - today |
| `/close-day?scope=overdue` | All past unlearned lessons |
| `/settings/notifications` | Reminder to close the day |

Server actions: `closeDay`, `quickMark`.

### Acceptance criteria

#### A. Structure

- AC-5.1 After the entrance, the main one opens: the menu on the left, 4 tiles on top, below “Today”, below “Requires attention”.
- The AC-5.2 layout is designed to be 1280 px wide; there is no horizontal scrolling at 1024 px.
- AC-5.3 When the dashboard is empty, show zero-valued statistics and the setup checklist together. Checklist progress updates automatically (AC-1.50–AC-1.53).

#### B. Statistics

- AC-5.4 “Received this month” totals payments net of refunds by `paid_on` from the first of the month. Use the previous month for the comparison badge in AC-5.29.
- AC-5.5 "Must" = the amount of negative balances and the number of such customers.
- AC-5.6 "Lessons in the week" = lessons held / all uncancelled lessons of the current week Mon-Sun.
- AC-5.7 "Active Clients" = not in the archive, with a lesson in 30 days or a future lesson. Each tile leads to its own section.

#### C. Today.

- AC-5.8 Tape of the week shows the number of lessons by day, today highlighted, arrows flip weeks, clicking on the day changes the list.
- AC-5.9 Time lessons with status and payment icon.
- AC-5.10 "Past" and "No Appearance" are available only at the beginning of unmarked lessons, note immediately, the toast with the cancellation of 5 seconds; "Cancel" opens the modal of scenario 3.
- AC-5.11 There are no quick action lessons in the future.
- AC-5.12 Empty Day - "There are no lessons today" and "Set a lesson."

#### D. It needs attention.

- AC-5.13 Three groups, up to 5 lines in each, are empty hidden; everything is empty - "It's all right."
- AC-5.14 "Lessons without a mark" → `/close-day?scope=overdue`, lessons are grouped by day.

#### E. Closing the day

- AC-5.15 The primary Close day action for today is available once the last lesson of the day ends and past unmarked lessons remain. Preserve the overflow entry described above for earlier eligible lessons. Hide the action when there are no eligible lessons.
- AC-5.16 Default lines are "Past"; ongoing lessons are not shown.
- AC-5.17 Show package balance or prepaid coverage when applicable. Otherwise, “Record payment” prefills `resolvePrice` and the last payment method, with editing available (AC-5.32).
- AC-5.18 Initialize no-show billability from its billing policy and allow an override. The row payment stays a separate action.
- AC-5.19 Offer the three cancellation outcomes. Only a late client cancellation can be billable.
- AC-5.20 “Done” applies everything in one transaction; nothing changes when an error occurs and a message is displayed.
- AC-5.21 Return completed and no-show counts, accrued amounts, and cash received from the batch. The modal displays the settlement split in AC-5.33.
- AC-5.22 Re-submitting does not create duplicate charges and charges.
- AC-5.23 Collapse lessons already marked into a single row.
- AC-5.24 Mode of the past days: bands by dates, old folded, "Everyone passed" on the group.

#### F. Reminder

- AC-5.25 Setup: On/off and time, default on, 21:00.
- AC-5.26 No more than once a day, only with unmarked lessons today and connected Telegram.

#### G. Access.

- AC-5.27 Data is only your account; all the boundaries of the day and week are in the user's time zone.

### Out of scope for the MVP

- Adaptive and mobile main - a separate sprint.
- Customizable widgets and block permutation.
- Full analytics charts are out of MVP scope. The small comparison indicators in AC-5.29 are part of the home design.
- Auto-labeled lessons.
- Texting and sending reminders - Scenario 6.

## Confirmed design refinements (2 December)

[Home and close-day artboards](https://claude.ai/artifact/8cXNPY9G4fL1Tr9EWLwJAe)

- **AC-5.28** Fix the full-height navigation rail on desktop. Put the profile and account settings entry at top. Show Home, Calendar, Clients and Payments, with applicable counters. Group Services and prices and Client messages under My practice. Put Support and Sign out at the bottom. Authentication remains passwordless.
- **AC-5.29** Monthly receipts show amount, change from the previous month and a weekly mini chart. Debt shows amount and debtor avatars. Week lessons show marked progress as N of M, with past, current and future days distinguished. Active clients show total and new clients that month.
- **AC-5.30** Use a centered, dimmed “Закрыть день” modal with date and lesson count.
- **AC-5.31** Sort lessons by time. Collapse already marked lessons into an expandable summary. Preselect Completed for unmarked lessons and apply it only on explicit close-day confirmation. Offer No-show and Canceled outcomes.
- **AC-5.32** Show payment status on each lesson’s second line. Distinguish package balance, prepayment, unpaid amounts, no-show and uncharged cancellation. Use Record payment to open the Scenario 4 panel. The separate per-lesson payment block in the original UI is superseded. Preserve atomic outcomes and payment behavior in AC-5.20–AC-5.22.
- **AC-5.33** Show daily assessed charges as Paid plus Awaiting payment, including billable no-shows and late cancellations. Paid is covered by package, advance or recorded payment. Awaiting payment becomes debt. Cash received today remains a separate dashboard or Payments figure.
- **AC-5.34** Keep the header, totals and actions fixed while a long lesson list scrolls. Aim to fit 8–9 unmarked lessons at the desktop reference size. Show the unpaid-to-debt explanation, Later, and Close day.

The first-run checklist coexists with the empty stat tiles (AC-1.50–AC-1.53). The 4 December reference confirms the primary close-day gate in AC-5.15. The 4- and 9-lesson fixtures are 17 and 16 December respectively. Follow the mobile reference for the responsive web layout.
