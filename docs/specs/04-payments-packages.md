# Scenario 4. Payments and packages

Purpose – one digit of the balance shows who owes or paid in advance, and you can mark the payment or sell the package in less than 15 seconds.

## Decisions

| Question | Resolution |
| --- | --- |
| The price of a lesson | Basic price of the service in → settings Individual price of the client for → service editing on a specific lesson |
| Currency | Only rubles, whole sums. |
| The debt model | Client Balance = − charge charge. Minus is debt, plus an advance. |
| When a lesson becomes a duty | At the time of marking "held" and with a paid late cancellation or no-show. Lessons planned - no |
| Payments | Manual: amount, date, method (transfer/cash/card/other), comment. Partial payments and overpayments are permissible |
| Corrections | Payment can be changed or deleted, the trace remains in the timeline. Return of money - payment with a minus. The withdrawal of “conducted” cancels the deduction, the balance grows by this amount. |
| Checks. | The check check is knocked out at the payment and the filter “without a check”. "My tax" - v2 |
| Package | N one service for a fixed price. Package templates are created in the service, each has its own expiration date or "without a deadline" |
| Exhausted package. | Status "expired", the remainder is visible, without automatic returns. No freeze. |
| The package's over. | The lesson is written off with money at the usual price, in the card prompt "sell a new package" |
| Late cancellation and no-show | In settings: the threshold of late cancellation in the hours, write off / do not write off (by default do not write off). In a particular lesson, you can change |
| Payer | Each student has his own balance, the parent has a contact. There is no family balance in MVP |
| Analytics. | Simplified: received, accrued and total debt for the selected month, breakdown by payment methods |

## How the balance works

Money is accounted for as in simple accounting: there is an arrival (payment) and an expense (deduction). The balance is not stored by a separate number – it is counted from these two lists each time, so it cannot be separated from history.

> The “Customer Balance & Payment & Write Off” scheme is in the original “Mini CRM: Scenarios and MVP” document.

Selling a package is a deduction on the price of the package, not a payment. The payment itself is made separately, you can immediately in the same form. If the client has taken the package and has not yet paid, he honestly goes into the red. Lessons on a package of money are no longer written off - only classes.

| Event. | What's happening? |
| --- | --- |
| Lesson marked "conducted", there is no suitable package | Write-off for lesson price |
| Lesson marked "conducted", there is an active package of this service | −1 lesson from the package, rubles do not touch |
| Late cancellation or non-appearance with the "paid" flag | How to teach a lesson: money or a lesson from a package |
| Regular cancellation, rescheduling | Nothing. |
| Removed or turned off the “paid” flag | The debit is cancelled or the class is returned to the package. |
| The price of the lesson has changed | The amount of deduction changes, in the timeline the record "price changed from ... to ..." |
| Group session (P1) | Each participant - a separate deduction at its own price |

The price is fixed at the time of carrying out: if you then change the price of the service, past deductions are not recalculated.

## Record payment

The “Make payment” button is in the client record, in the “Payments” section, in the list of debtors and on the main one (scenario 5). Shape:

1. The client is substituted if the form is opened from the card.
2. Amount - if there is debt, it is substituted; otherwise it is empty.
3. The date is today; you can choose the past, the future can not.
4. The method is a transfer / cash / card / other; the last selected one is remembered.
5. A comment is not necessary.
6. The check check check is knocked out is not necessary.

After saving - the toast "Payment 3,000 ₽ is made" with the button "Cancel" for 5 seconds, the balance is updated immediately.

Return of money – the “Return” switch in the same form: the amount is saved with a minus after confirming “Return 2,000 ₽ to the client?”.

## Packages.

### Package templates for a service

In the service card, the “Packages” block: the name (by default “8 classes”), the number of classes, the price, the expiration date in days or “without a deadline”. Nearby you can see the price of one lesson and the benefit against the base price. The template can be archived - already sold packages do not change.

### Sell a package

Open Sell package from the client record. Keep the existing package offers and custom option (session count, price, term). The December checkout defines the start choices, payment mode and debt toggle (AC-4.46–AC-4.48). Saving creates a package and a charge. Paid now also creates one payment in the same transaction. The original model supports partial payment. Whether to offer a partial amount directly in the new checkout remains open.

The term is counted from the start date inclusive: the package for 30 days purchased on December 1 is valid until December 30.

### How a package is used

- The client may have several active packages: for different services or purchased in advance. The one that expires earlier is written off; the packages without a term - after all with a term; with equality - bought earlier.
- The lesson should be the same service, and the lesson date (not the mark date) should be in the package term.
- Classes are over - the status "used", in the card prompt "The package is over - sell a new one?".
- The term has expired - the status "expired", the remainder is shown in gray. The lesson, marked retroactively with a date in time, is still written off from the package.
- The package can be canceled if you made a mistake in the sale - only until nothing is written off from it. The charge on the price of the package is cancelled.

### In the client record.

Next to the balance: "Package "8 lessons" · left 3 of 8 · to 30 dec." When there is 1 lesson left or until the end of the period of 3 days or less - a warning color.

## Cancellations and no-shows

→ "Payment" settings:

- “Late cancellation is less than N hours,” default 24.
- “Late cancellation”: write off or do not write off. See AC-4.30 for the open default and settings scope.
- “Not appearing”: write off / do not write off, by default do not write off.

In the cancellation dialog from Scenario 3, offer the “Billable” switch only for late client cancellations. The specialist can choose the final value. Show the applicable hint below the switch, such as “Late cancellation — charge ₽2,000” or “Deduct 1 lesson from the package”.

## Balance in the client record

In the header of the card (scenario 2) a large number:

- “Owes ₽4,000” in red.
- Advance 2,000 ₽ in green.
- "0 ₽" is neutral.

Show “Record payment” and “Sell package” next to the active package section. Include payments, refunds, lesson charges, package sales, package usage, voided charges, price changes, and payment edits and deletions in the client timeline. The “Money” filter shows those events only.

The individual price is visible in the customer service block: "Customer price of 1,800 ₽ (Basic 2,000 ₽)".

## Section “Payments”

The "Payments" menu item with three tabs, in this order (D4.1):

1. **All payments** — list for the period: date, client, amount, method, receipt mark. Filters: month (current by default), method, "no receipt". Click opens editing. **Default tab.**
2. **Debtors** — clients with a negative balance, largest debt first: name, debt, last lesson, "Record payment". Archived debtors keep an "archive" badge. Header tiles per D4.2.
3. **Summary** — dashboard per D4.3: month switcher compared with the previous month, four tiles, weekly receipts chart, methods, top debtors, receipts and packages.

## Edge cases

| Situation | Behavior |
| --- | --- |
| “Conducted” was marked twice (double click, two tabs) | One deduction: uniqueness for the participant of the lesson |
| Removed from the lesson from the package, and the package has already expired | The class returns to the package, the status remains “expired” |
| Removed "conducted", the package was "used" | The class returns, the package is again “active” if the deadline has not passed |
| Changed the basic price of the service | New lessons at a new price; conducted and individual prices do not change |
| The client has an individual price and package | Package is more important: the lesson is written off |
| Package for another service | Lesson is written off with money |
| Paying more debt | The remainder becomes an advance, the following lessons extinguish it. |
| Returning More Balance | Allowed, the warning "Once refunded, the customer will be owed 1,000 ₽" |
| Payment by future date | You can't, a mistake on the date field. |
| Deleted the payment | Balance recalculated, in the timeline "Payment 3,000 ₽ from November 12 removed" |
| A client in an archive with debt | Remains in the "Debtors" with a badge, payment can be made |
| Cancellation of a package from which classes have already been written off | You can’t: 2 classes have already been written off from the package. Cancel them or leave the package. |
| Package sold for less than the price | The package is active, the client is in minus for the difference |
| Lesson with a price of 0 (trial) | Write-off 0 ₽ for history, balance unchanged |
| Changing the series "this and the next" | Money is not affected: only lessons are written off |
| The boundaries of the month in the results | By user time zone |

## Implementation notes for agents

Expands the scenario model 1–3. The money is whole rubles in `integer`. The balance is not stored, but is considered a request; cache can be added later, MVP is not needed.

### Data model

**`services`**(Scenario 1) - `base_price int not null ≥ 0`.

**`client_service_prices`**– Individual Prices

- `id, workspace_id, client_id, service_id, price int ≥ 0`; unique `(client_id, service_id)`

**`package_offers`**- package templates in the service

- `id, workspace_id, service_id, name, lessons_count int > 0, price int ≥ 0, validity_days int null` (null - no term), `archived_at null`

**`client_packages`**- packages sold

- `id, workspace_id, client_id, service_id, offer_id null, name, lessons_total, price, starts_on date, expires_on date null, status (active | used | expired | cancelled), cancelled_at null, created_at`
- `expires_on = starts_on + validity_days − 1`

**`charges`**- deductions in rubles

- `id, workspace_id, client_id, kind (lesson | package), lesson_participant_id null, client_package_id null, amount int ≥ 0, charged_on date, voided_at null, void_reason null, created_at`
- `charged_on` - lesson date or start date; partial unique `(lesson_participant_id) where voided_at is null`

**`package_usages`** — lessons deducted from packages

- `id, client_package_id, lesson_participant_id, voided_at null, created_at`; partial unique `(lesson_participant_id) where voided_at is null`

**`payments`**

- `id, workspace_id, client_id, amount int ≠ 0` (negative for refunds), `paid_on date ≤ today, method (transfer | cash | card | other), comment null, receipt_issued bool default false, deleted_at null, created_by, created_at, updated_at`

**`lesson_participants`** (Scenario 3) — add `price int null` for the price captured when a lesson is marked complete or its price is manually edited.

**`workspace_settings`** — `late_cancel_hours int default 24, late_cancel_billable bool default false, no_show_billable bool default false`.

**`client_events`**(Scenario 2) - new types: `payment_added, payment_edited, payment_deleted, refund_added, charge_created, charge_voided, price_changed, package_sold, package_used, package_cancelled, package_expired`.

### Logic

- `getBalance(clientId)` = sum of `payments.amount` for rows without `deleted_at` − sum of `charges.amount` for rows without `voided_at`.
- `resolvePrice(participant)` = `lesson_participants.price` ?? `client_service_prices.price` ?? `services.base_price`.
- Call `settleParticipant(participantId)` whenever `attendance` or `billable` changes. If the participant is billable (completed, or a late cancellation or no-show with `billable = true`) and has no active deduction, call `pickPackage` and create either a `package_usage` or a `charge` using `resolvePrice`, with a snapshot in `participant.price`. If the participant becomes non-billable, set `voided_at` on the active charge or usage and recalculate the package status. The function is idempotent and runs in a transaction with the participant row locked.
- `pickPackage(clientId, serviceId, lessonDate)` selects packages with status `active`, `used`, or `expired` that have a remaining balance > 0 and satisfy `starts_on ≤ lessonDate ≤ expires_on` (or have no expiry date). Sort by `expires_on asc nulls last, created_at asc`.
- `remaining(pkg)` = `lessons_total` − the number of active `package_usages`. Leave `cancelled` unchanged. Set the status to `used` when the remaining count is 0. If `expires_on` is before today, set it to `expired`. Otherwise use `active`. Recalculate on every use and in a daily job.
- `isLateCancel(lesson, cancelledAt, settings)` is true if the lesson starts in less than `late_cancel_hours`.

Unit tests cover package selection order, a single deduction after repeated calls to `settleParticipant`, making a participant billable and then non-billable, inclusive expiry in the user’s time zone, and balances with refunds and deleted payments.

### Routes

| Route. | What? |
| --- | --- |
| `/payments` | Redirect to `/payments/list` (D4.1) |
| `/payments/debtors` | Debtors |
| `/payments/list` | All payments, filters in query: `?month=2026-12&method=cash&no_receipt=1` |
| `/payments/summary?month=` | Monthly results |
| `/clients/[id]` | Balance, package, buttons, filter tape "Money" (Script Supplement 2) |
| `/settings/services/[id]` | Packet template block |
| `/settings/billing` | Cancellations and no-shows |

Server actions: `createPayment, updatePayment, deletePayment, sellPackage, cancelPackage, setClientPrice, setLessonPrice, savePackageOffer, saveBillingSettings`.

### Acceptance criteria

#### A. Prices

- AC-4.1 Service is not saved without `base_price`; the price is a whole ≥ 0.
- AC-4.2 The individual price of the client exceeds the base price for new lessons of this service; deletion returns the base price.
- AC-4.3 The price on a particular lesson overlaps both and is saved in `lesson_participants.price`.
- AC-4.4 A change in the base or individual price does not change the charge-offs already created.

#### B. Balance and deductions

- AC-4.5 Balance equals payments − active charges. Display “Owes ₽X” (< 0), “Credit ₽X” (> 0), or “₽0”.
- AC-4.6 Marking “held” without a suitable package creates exactly one deduction to `resolvePrice`.
- AC-4.7 Repeated mark (double request, second tab) does not create a second deduction.
- AC-4.8 Withdrawal "conducted" or shutdown of `billable` cancels the deduction, the balance increases by its amount, in the `charge_voided` tape.
- AC-4.9 Changing the price of a completed lesson updates its charge and records `price_changed` with the old and new prices.
- AC-4.10 Scheduled and routine cancelled lessons do not affect the balance.
- AC-4.11 Lesson with a price of 0 creates a deduction of 0 ₽.

#### C. Payments.

- AC-4.12 Amount > 0 is required, date ≤ today, method from the list; for debt the amount is pre-filled with debt.
- AC-4.13 The last selected method is substituted in the following form.
- AC-4.14 After saving the toast with "Cancel" for 5 seconds; cancellation removes the payment without a trace in the timeline.
- AC-4.15 Store a refund as a negative amount after confirmation. If the refund would make the balance negative, show a warning with the resulting amount.
- AC-4.16 Payment correction writes `payment_edited` with modified fields; Deletion soft (`deleted_at`), `payment_deleted` event.
- AC-4.17 Check knocked out is switched from the payment list with one click.

#### D. Packages.

- AC-4.18 Template: title, classes > 0, price ≥ 0, term in days > 0 or "no term"; shows the price of the lesson and the difference with the base price.
- AC-4.19 Archived template is not offered on sale; packages sold on it do not change.
- AC-4.20 A sale creates a `client_package` (copying its name, lesson count, price, and expiry), a charge with `kind = package` and, if “Client paid now” is selected, a payment for the stated amount. All operations run in one transaction.
- AC-4.21 You can sell "your package" without a template.
- AC-4.22 `expires_on = starts_on + validity_days − 1`; the package is valid for the last day in the user's time zone.
- AC-4.23 A completed or otherwise billable lesson of the same service dated within the term of an eligible package debits one session instead of money.
- AC-4.24 With several suitable packages - the closest to expiration, without a term - the last, with equality - purchased earlier.
- AC-4.25 At zero remaining sessions, set status to `used` and offer to sell a new package. For the next billable lesson, use another eligible package if available, otherwise charge the lesson price.
- AC-4.26 Every day and when you open the card, packages with `expires_on` < today are translated into `expired`; the remainder is visible.
- AC-4.27 Withdrawal "held" returns the lesson; `used` with balance > 0 again `active` if the deadline has not passed.
- AC-4.28 Cancellation of the package is possible only without use and cancels its deduction; otherwise, an error with the number of classes used.
- AC-4.29 In the card "N left from M · to <date>"; at N = 1 or ≤ 3 days to the end - a warning color.

#### E. Cancellations and omissions

- AC-4.30 Configure a 1–72 hour late-cancellation threshold (baseline 24 hours) and charge policies for late cancellation and no-show. The source schema defaults both policies to off. The late-cancellation toggle default and per-service versus workspace settings scope remain open (AC-3.43).
- AC-4.31 Offer the Billable switch for late client cancellations and allow the specialist to override its initial value. See AC-4.30 for the open default.
- AC-4.32 Under the flag is a hint that will be written off: the amount or "1 lesson from the package".
- AC-4.33 Setting changes do not recalculate past lessons.

#### F. Section “Payments”

- AC-4.34 “Debtors”: Clients with a balance < 0 on the decrease of debt, the amount at the top, archived with a badge; empty state “Nobody should”.
- AC-4.35 "All Payments": filters month, method, no check; filters are stored in the URL.
- AC-4.36 "Summary": received (payments and returns on `paid_on`), accrued (active deductions on `charged_on`), debt for today; breakdown of received by methods; presented as the D4.3 dashboard.
- AC-4.37 Amounts are formatted “23,500 ₽” with indissoluble spaces.

#### G. Client card

- AC-4.38 In the header of the card - balance, buttons "Make payment" and "Sell the package", block of the package.
- AC-4.39 Filter tape "Money" shows only monetary events.

#### H. Access and integrity

- AC-4.40 All new tables with `workspace_id`; other people's data is not available (checks as in scenarios 1-3).
- AC-4.41 `settleParticipant`, `sellPackage` and payment transactions are executed in transactions; competitive queries do not give double deductions (there is a test).

### Out of scope for the MVP

- Acquiring, online payment, links to payment.
- "My Tax" integration and automated receipt issuance (v2). The MVP stores the receipt-issued flag.
- Family balance for several students.
- Pausing or extending packages and transferring the remaining balance.
- Reminders to debtors (Scenario 6)
- Schedules and analytics are more complicated than the month’s results.
- Other currencies and pennies.

## Confirmed design refinements (2 December)

[Payment and package panels](https://claude.ai/artifact/8cXNPY9G4fL1Tr9EWLwJAe)

- **AC-4.42** Record payment and Sell package are tabs of one 420 px right-side panel. Show the client name, package remainder and outstanding balance at the top.
- **AC-4.43** Use an editable amount and shortcuts for the whole debt, debt plus 4 lessons, and debt plus 8 lessons. Calculate the lesson estimate at the client’s individual price. Show the selected shortcut in graphite.
- **AC-4.44** Show bank transfer, cash and card, payer selection defaulting to the designated payer, date defaulting to today, optional comment and receipt flag.
- **AC-4.45** Show the balance after payment and update the amount on the submit button as the amount changes.
- **AC-4.46** Package offer cards show name, per-lesson price, duration, discount relative to the individual price and total. Use a pale-mint selection without a border and a graphite radio indicator.
- **AC-4.47** Offer Start after current when there is an active package, or Start today. Show the current balance and expiry. Offer Paid now or Pay later. Paid now shows method, payer and receipt flag.
- **AC-4.48** When there is debt and Paid now is selected, offer a checked-by-default toggle to settle prior debt. Total equals package price plus selected debt. Record the sale with one payment and allocate it to debt first, with the remainder applied to the package. With Pay later, hide the debt toggle and offer Sell for the package price. Keep the operation atomic (AC-4.20, AC-4.41).

Use service and lesson date to select an eligible package with remaining lessons. Prefer the earliest expiry, then the earliest purchase, with packages without expiry last (AC-4.22–AC-4.27). A billable participant creates either one deduction from a package or one monetary charge. Keep no-show and late-cancellation charges conditional on billability. An ordinary cancellation creates neither.

The P0 scope includes recording payments, packages, debt and basic monthly totals. The Debtors, All Payments and Summary tabs in AC-4.34–AC-4.37 are specified. The release priority and exact scope of that dedicated area remain open. The demo supports payment and package sale panels. It starts with the prior-debt option unchecked (AC-4.48), and its local settlement matches packages by client and date without a service match. A full allocation ledger, refunds, expiry and reversal remain MVP requirements where specified.
