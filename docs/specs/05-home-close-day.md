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

1. The “Close the Day” button opens the “Close the Day – December 1” sidebar.
2. It features today’s unmarked lessons: time, client, service and **outcome switch Past/No-Show/Cancel**, default “Past.”
3. On the right, show the **“Paid”** switch, prefill the amount from the lesson price, and select the last payment method used. For a lesson covered by a package, show “From package · 3 remaining” in place of the switch. If the client’s prepaid credit covers the lesson, leave the switch off and show “Uses prepaid credit”.
4. When “No Appearance”, the “paid” flag is set up from scenario 4, it can be switched. When "Cancel" you need to choose: "Cancel customer in advance", "Cancel customer late", "Cancel I". Payable can only be a late cancellation by the client - by setting up.
5. Collapse lessons already marked today into a row such as “Already marked: 2”.
6. "Ready" applies everything at once. Bottom line: “A 5 · No Appearance 1 · Accrued 9,000 ₽ · Received 4,000 ₽” and the “Main” button. An error in a separate lesson can then be corrected in his card.

For past unmarked lessons, the same screen opens, but the lessons are grouped by day, the old days are curled up, each group has “Everyone is gone.”

**Reminder.**In the notification settings - "Reminder to close the day" (on) and time (21:00). A reminder goes away once a day, only if today there are lessons without a mark and Telegram is connected. The text itself and the sending is scenario 6.

## New user

While there is not a single lesson in the office, instead of statistics and blocks on the main checklist from onboarding: “Add a client”, “Put the first lesson”, “Connect Telegram” (you can skip). Items are marked themselves when the action is performed. After the first lesson, the main one goes into the usual form.

## Edge cases

| Situation | Behavior |
| --- | --- |
| Lesson's on right now. | In Today, the badge “goes”; it does not fall into the closing of the day until it is over. |
| Boundaries of day and week | By user time zone |
| Lesson added retroactively after the close of the day | Gets into "Lessons Without a Mark" |
| In closing turned off “Payed” after entering the amount | Payment is not created. |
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
- AC-5.3 There is no lesson yet – a checklist instead of tiles and blocks; points are marked automatically.

#### B. Statistics

- AC-5.4 “Received this month” totals payments net of refunds by `paid_on` from the first of the month. The caption shows the previous month’s total.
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

- AC-5.15 The button is visible when `isCloseDayAvailable`; with unmarked lessons for the rest of the day - the item in the menu "..."; without unmarked - hidden.
- AC-5.16 Default lines are "Past"; ongoing lessons are not shown.
- AC-5.17 "Payed" is included with the amount of `resolvePrice`, if the lesson is not from the package and the advance is not enough; when the package is signed with the remainder; when the advance is turned off with the signature.
- AC-5.18 "No Appearance": Flag "paid" by setting, you can switch.
- AC-5.19 "Cancel": three options; paid can only be "Cancel customer late" by setting up.
- AC-5.20 “Done” applies everything in one transaction; nothing changes when an error occurs and a message is displayed.
- AC-5.21 Outcome: Number of conducted and non-appearances, accrued and received.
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
- The charts are on the main.
- Auto-labeled lessons.
- Texting and sending reminders - Scenario 6.
