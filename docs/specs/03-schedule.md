# Scenario 3. Schedule

The goal is to once describe the regular classes of the student and then only mark, transfer and cancel, without creating each lesson with your hands. Here are individual classes; groups - scenario 7, payments and packages - scenario 4.

## Decisions

It was agreed on December 1st:

| # | Question | Resolution |
| --- | --- | --- |
| 1 | End of the series | By default, indefinite; “until date” and “N classes” options. Classes are created 8 weeks in advance and are automatically regenerated. |
| 2 | "This and the following" with manual edits | Only untouched future occupations change. Changed manually and already marked (passed, canceled) do not touch |
| 3 | Rescheduling | We shift the time of the same lesson; in the client’s tape – “transferred from 18:00 to 17:00” |
| 4 | Vacations | Action "Skipping period" for the series: classes in the range are canceled without writing off |
| 5 | Late cancellation | When we cancel, we ask who canceled. If the client is a “write off as conducted” switch, without a threshold in the clock |
| 6 | "Confirmed" | Manual mark in MVP; automatic - when the bot appears |
| 7 | Automatic "passed." | Nope. Untitled classes await in “Close the Day” (Scenario 5) |
| 8 | Drag and drop on the calendar | P1. In MVP transfer through the form |
| 9 | "Where" | Field with reference to the call or address; substituted in templates |
| 10 | Time zones | Use the specialist’s time zone throughout. Templates show it explicitly, for example “18:00 Moscow time”. |

By default, without separate discussion:

- Price and duration are fixed in the lesson at the time of creation; the change in the price of the service does not change the past.
- Time-crossing is a warning, not a ban.
- Clicking on an empty slot opens a form with a set time.
- On the phone, the default view is “day”, on the computer – “week”.
- Working hours are the background; work outside of them can be created.

## Creating a lesson

One form for a one-time lesson and for a series is the difference in the "Repeat" switch. It opens from four places:

1. "+ Create → Occupation" in the cap is an empty form, date = today, time = the nearest even hour.
2. Click on the empty slot in the calendar - the date and time are set.
3. “Occupation” in the header of the client record – the client is framed.
4. “Appoint a schedule” (client record and button after the creation of the client) – the client is substituted, “Repeat” is immediately turned on.

| Field. | By default. | How does it work? |
| --- | --- | --- |
| Client | — | Search for active and customers on pause (no archives). At the end of the list "+ New client "request" - creates a client with this name, without closing the form |
| Service | The last one is the client, or the first one on the list. | Individual Services Only (Group Scenario 7) Changing the service rewrites the duration and price, if they are not ruled by hands |
| Date and time | slot-in | Time step 5 minutes. The past date is permissible - to enter the lesson retroactively |
| Duration | service | You can change it 5-480 minutes. |
| Price. | service | You can change the individual price for this class or series. |
| Where | from the client's last session. | Link or address, up to 300 characters; link in lesson details is clickable |
| Again. | switched off | See “Series” section |

When a lesson overlaps another one, show a warning under the time field, such as “Overlaps with Petya, 18:00–19:00”. For a series, show “3 lessons in the next 8 weeks overlap · Show”. Saving remains available.

After saving, show “Lesson created” or “Series created: Tue, Thu at 18:00”. Move the calendar to the week of the first lesson. The “Send confirmation” action will be available when message templates are implemented.

## Recurring series

A series defines the client, service, days, and times and automatically generates individual lessons. Each lesson can be marked, rescheduled, or canceled independently.

### Customization in form

The "Repeat" switch reveals:

- **Days of the week**– Mon-Sun chips; the day of the selected date is marked immediately.
- **TIME**- one for all days; the link "Different time by day" shows the time field of each day (at 18:00, that 17:00).
- **From the date**– from the form date field.
- **Ends**- "Never" (default) / "Date" / "After N classes".
- The final line under the settings: "Each watt and watt at 18:00, starting from December 2, indefinitely."

Classes are created for 8 weeks in advance; once a day the background task creates the missing ones, so that the horizon is always 8 weeks. For the user, this is imperceptible: the series simply “goes”.

### Changes: "Only this" or "This and the following"

Any change in the class from the series (time, day, duration, price, "Where", cancellation) ends with the question:

- **This lesson only** — update one lesson and mark it as manually edited. Later changes to the series leave it alone.
- **This and following lessons** — split the series on this lesson’s date. End the old series the day before and start the new series with the updated settings. Replace future unmodified lessons from the old series with lessons from the new one. Keep manually edited, marked, and canceled lessons as they are.

Example: a series of watts 18:00, one lesson has already been transferred by hand to Wednesday. From December 15, the series moves to 19:00 → all future Tuesdays become 19:00, and Wednesday remains Wednesday. After saving - the result: "Changed 6 classes, 1 manually modified left unchanged."

### Actions with the whole series

Available from the card of any class of the series and from the client record (scheduling line in summary):

- **Skip the**period - dates "from ... to ..." Classes of the series in the period are canceled with the cause of a “break”, without writing off; the period is remembered so that the auto generation does not return them back. You can take a break - future classes will return.
- **Modify the schedule**- the same form of the series with the question "From what date?" (= "this and next" from the nearest class after the date).
- **Complete the**series - from the date; future unmarked classes after it are deleted (with the confirmation of "Delete 14 future classes?"), past remain in history.

One client can have several series (mathematics on Tuesdays, physics on Fridays) - in the summary of the card, each with its own line.

## Calendar

Section "Calendar", two types:

- **Week**(default on the computer) - Mon-Sun, a grid of 30 minutes. The range of hours is from the early of the "start of the working hours / first lesson of the week" to the late of the "end of the working hours / last lesson", without working hours - 8:00-22:00.
- **Day**(default on the phone) - one column, the same grid; hands and swipe between days.

Above the grid: "Today →", date selection, "Day / Week" switch, checkbox "Show Cancelled" (off). The selected view and week are saved in the address. Non-working hours - a gray background, the current time - a horizontal line.

**Class Block**- height in duration; inside time, customer name, service (if fit). The conditions are visually different:

| Status. | What it looks like (for layout) |
| --- | --- |
| Scheduled. | flatblock |
| Confirmed. | accent-box |
| Past and unmarked | noticeably highlighted - asks for action |
| It's gone. | muffled, checkmark |
| Didn't come. | subdued, warning color |
| Cancelled. | covertly or, with a checkbox, crossed out |
| From the series | repeater |

Intersecting classes stand side by side in one column, dividing the width. Clicking on the block opens the lesson details, clicking on an empty place – the form of creation.

## Lesson details

The panel on the right (on the phone - the bottom page). Top down:

1. Customer name (link to the card), status, service, date and time, duration, price, and the call link or mapped address (AC-3.44).
2. The line of the series, if there is: "Series: W, that 18:00 · indefinite" and the action menu with the series.
3. Open customer reminders (check notes) are only in the client’s immediate unmarked activity and what’s going on now.
4. Actions – depending on time and status:

| When | Actions |
| --- | --- |
| Future, scheduled | Primary: Confirm. Secondary: Reschedule or Cancel (AC-3.42). |
| Future, confirmed | Primary: Reschedule. Secondary: Cancel. Remove confirmation stays in the overflow menu (AC-3.42). |
| Started or ended, attendance unmarked | Primary: Completed. Secondary: No-show and Cancel. Reschedule stays in the overflow menu (AC-3.41). |
| It's gone. It's gone. | The field "What passed, what was asked" (note to class) · Change the mark |
| Cancelled. | Return (if the date is in the future or today) · Change "write off / do not write off" |

In the menu "..." always: Edit (service, duration, price, "Where"), Delete - only for a one-time lesson without marks (created by mistake). Classes from the series are not deleted, only canceled.

### Rescheduling

The panel (D1.2) shows a new date, time, and duration in the order of D3.1, prefilled with the current values, and checks for overlaps. For a series, offer “This lesson only” or “This and following lessons”. Rescheduling clears confirmation because it applied to the old time. Log “Rescheduled from … to …” in the client’s timeline. The message templates scenario will add “Notify about rescheduling”.

### Cancellation

Modal:

1. **Who canceled?** — “Client” or “Me”.
2. For a client cancellation, choose advance or late notice. Only late notice offers a charge switch and balance preview. See AC-3.43 for the open default.
3. The reason is an optional string.
4. For a series, offer “This lesson only” or “This and following lessons”, which ends the series from that date.

## Lesson statuses

> Scheme "Occupation Status · 5 states" - in the source document "Mini CRM: Scenarios and MVP".

"Past" and "Didn't Come" can be switched between each other and removed altogether; "Return" only works for classes today and later. Participation status (came / didn’t come / canceled) and the flag “write” are stored by the person in the lesson – they are based on fees (scenario 4) and groups (scenario 7).

## Edge cases

| Where | Situation | Resolution |
| --- | --- | --- |
| Series | "After 10 Classes" series, part cancelled | Cancellations do not count: the series recreates classes until 10 uncancelled are recruited. Skipping a period doesn't eat the bill either. |
| Series | The date on the form is Tuesday and the days are Thursday only. | The first lesson is the next Thursday not earlier than the date; the final line shows this. |
| Series | Start date in the past | Past classes are created and fall into "not noted"; up to 8 weeks ago, then the error "Start date is not earlier than 8 weeks ago" |
| Series | "This and the Next" in the First Class of the Series | We do not divide the series, but change its parameters completely. |
| Series | The client is archived, he has a series. | Masha has 2 episodes and 14 future classes. To complete the series and delete future classes? – without this you can not archive. |
| Series | The client is on pause. | Dialogue suggests "skip period" for all of its series with pause dates; you can opt out |
| Series | The service of the series moved to the archive | The series continues to work with fixed price and duration; in the new forms of service there is no |
| Rescheduling | Rescheduled for the day when the same series already has a lesson | Allowed, the intersection warning is displayed as usual |
| Rescheduling | Transfer to the past (actually done yesterday) | Allowed; class falls into "not noted" |
| A mark. | Click "Past" before class begins | “Past/Not Come” buttons appear from the beginning of the class; before it – only through “...” with confirmation. |
| A mark. | Wrong mark. | “Change the mark” switches “went   did not come” or returns to “not noted”; in the timeline – the event of changing the mark |
| A mark. | "I didn't come" - write off | By default yes (as in MVP solutions); in the lesson details, the “do not write off” switch |
| Cancellation | Return the cancelled past class | It is impossible not to break history; it is possible to create a new one-off. |
| Cancellation | Return an activity canceled through “Skipping a Period” | Allowed for one; for all - "Take a break" |
| Time. | The specialist changed the time zone in the profile | Already created classes save the moment in time; the series further generate "18:00" in the new belt. Before the shift - a warning |
| Calendar | Class through midnight (23:30-00:30) | MVP is not allowed: the end of the class is no later than 23:59 of the same day |
| Calendar | Multiple classes at the same time | Divide the width of the column; on the phone a list in the same slot |

## Implementation notes for agents

Scenarios 1-2 are expected to be implemented. Order: → data schema function of generation of series with unit tests → blocks A–H. Generation is the most fragile part of the whole product: its tests are written before the interface.

### Scenario data model 3

**`lesson_series`**

- `id` · `user_id` · `client_id` · `service_id`
- `slots` jsonb - `{"weekday":2,"time":"18:00"}` array, 1-7 elements, days do not repeat; time - local in the specialist time zone
- `duration_min` · `price_kopecks` · `location` text, nullable, ≤ 300
- `starts_on` date · `ends_on` date, nullable · `max_count` int, nullable, 1–200 · `generated_until` date
- `status` enum: `active` | `ended` · `created_at`, `updated_at`

**`series_skips`**- breaks

- `id` · `series_id` · `from_date` date · `to_date` date, ≥ `from_date` · `created_at`

**`lessons`**

- `id` · `user_id` · `series_id`, nullable · `slot_start` timestamptz, nullable – the original slot of the series, does not change during transfer; uniqueness (`series_id`, `slot_start`)
- `service_id` · `starts_at` timestamptz · `duration_min` · `price_kopecks` · `location`
- `status` enum: `scheduled` | `confirmed` | `done` | `cancelled`
- `detached` bool, default false - "manually modified", excludes from the mass changes of the series
- `cancelled_by` enum: `client` | `specialist`, nullable · `cancel_kind` enum: `manual` | `break`, nullable · `cancel_reason` text, nullable
- `created_at`, `updated_at` · Index (`user_id`, `starts_at`)

**`lesson_participants`** — an individual lesson has exactly one row. Group lessons (Scenario 7) and payments (Scenario 4) build on it.

- `id` · `lesson_id` · `client_id` · Uniqueness (`lesson_id`, `client_id`)
- `attendance` enum: `expected` | `attended` | `no_show` | `cancelled`
- `billable` bool – is it paid / written off · `price_kopecks` – a copy of the lesson price at the time of creation

**`lesson_changes`**- a story for the client tape

- `id` · `lesson_id` · `client_id` · `type` enum: `rescheduled` | `cancelled` | `restored` | `marked` | `unmarked` | `confirmed` | `unconfirmed` | `edited` · `from` jsonb · `to` jsonb · `created_at`

Changes in the general features of the scenario 2: `hasHistory(client)` = there is at least one participation in any status.

### Generating recurring lessons

The pure function `planSeriesSlots(series, skips, timezone, existingSlotStarts, untilDate)` returns a list of new `slot_start` values. It follows these rules.

1. Iterate from max(`starts_on`, `generated_until` + 1) to min(`untilDate`, `ends_on`).
2. For each day with a matching weekday in `slots`, construct the local time and convert it to UTC using `timezone`.
3. Skip days covered by `series_skips` and start times in `existingSlotStarts`.
4. If `max_count` is set, stop when the series has `max_count` non-canceled lessons.

The wrapper creates lessons and participant rows in one transaction and updates `generated_until`. The horizon is today plus 56 days in the specialist’s time zone. A daily background job processes all `active` series. If `ends_on` is in the past or the series reaches `max_count`, set it to `ended`.

Cover at least these cases in unit tests: Tue/Thu at 18:00 for eight weeks (16 slots), different times by weekday, `ends_on`, `max_count` = 10 with two cancellations, a break from December 30 through January 8, repeat runs without duplicates, and different UTC times for `Europe/Moscow` and `Asia/Yekaterinburg`.

### Routes

| Route. | Screen. |
| --- | --- |
| `/calendar?view=week&date=2026-12-07` | Calendar; `view` = `week` \| `day` |
| `/calendar?…&lesson=<id>` | Open lesson details (you can give a link) |
| panel (D1.2) | Creating a Class · Moving · Cancel · Editing · Modify Schedule · Skip a Period · Finish a Series — over the current screen, never navigating (D1.1) |

### Acceptance criteria

#### A. Creation

- **AC-3.1** The form opens from four places ("+ Create", an empty slot, "Occupation" and "Appoint Schedule" in the client record) with a prefill from the section "Creating a Class". The flags that hid those buttons in Scenario 2 are included.
- **AC-3.2** In the choice of the client - only `active` and `paused`. A new client “request” creates a client according to the rules of AC-2.2 and selects it, the form is not closed.
- **AC-3.3** In the choice of service - non-archival `individual`. Changing the service rewrites the duration and price only if the user has not changed them.
- **AC-3.4** Checks: duration 5-480; price ≥ 0; class ends no later than 23:59 of the same day; date no earlier than 8 weeks ago; "Where" ≤ 300 characters.
- **AC-3.5** A one-off lesson creates one row in `lessons` (`scheduled`) and one in `lesson_participants` (`expected`, `billable` = true, with the price copied).
- **AC-3.6** Intersection with uncancelled classes is shown with a warning and does not block saving; for the series, the number of intersections on the horizon of 8 weeks and the drop-down list.
- **AC-3.7** After saving - toast and switch calendar for the week of the first class. Repeating the query does not create duplicates (idempotence key).

#### B. Series

- **AC-3.8** "Repeat": Day chips (day of selected date marked), one time or "Different time by day", ending "Never / Date / After N", the final line is updated with each change.
- **AC-3.9** Saving creates `lesson_series` and generates lessons through the horizon using the recurring lesson rules. A past start date creates past lessons with status `scheduled`.
- **AC-3.10** The daily background job adds due lessons and closes completed series. Two consecutive runs produce no duplicate lessons.

#### C. Modification of series

- **AC-3.11** “This lesson only” updates one lesson and sets `detached` to true.
- **AC-3.12** "This and the following" from date D: the old series gets `ends_on` = D − 1; a new one with new parameters and `starts_on` = D is created; the classes of the old series with the date ≥ D, `detached` = false and the status of `scheduled` or `confirmed` are deleted and replaced by the generated ones; the rest do not change. Toast: "Modified N, left unchanged M."
- **AC-3.13** If D is the date of the first class of the series, the series is not divided: its parameters change according to the same rules for replacing classes.
- **AC-3.14** “Skip a period” creates `series_skips`. For lessons in that period, change `scheduled` or `confirmed` to `cancelled`, set `cancelled_by` to `specialist` and `cancel_kind` to `break`, mark participation `cancelled`, and set `billable` to false. “Remove break” deletes `series_skips`, restores to `scheduled` the lessons with `cancel_kind` = `break` and a date on or after today, and generates any missing lessons.
- **AC-3.15** "Complete the series" from date D: `ends_on` = D − 1; classes with date ≥ D and status `scheduled` / `confirmed` are deleted after confirmation with their number; if D ≤ today - `status` = `ended`.
- **AC-3.16** "Change Schedule" asks for a date and runs as AC-3.12 from the first class of the series after that date.

#### D. Calendar

- **AC-3.17** Types of "week" and "day"; without `view` in the address - "day" at a width of less than 768 px, otherwise "week". View and date live in the address; "Today" and arrows change the period.
- **AC-3.18** Grid clock range - according to the rule from the "Calendar" section; non-working hours - in the background; current time line on the present day.
- **AC-3.19** The class block reflects the state from the table of states, past unmarked highlighted; classes from the series - with a repeat icon. Cancellations are hidden until "Show Uncancelled" is turned on.
- **AC-3.20** Overlapping lessons share the width of their column and are shown side by side.
- **AC-3.21** Click on the empty space opens the form with the beginning of the half-hour slot; click on the block - the lesson details (`lesson` in the address).
- **AC-3.22** Week with 60 classes is loaded with one request and drawn without noticeable delays.

#### E. Class card and grades

- The **AC-3.23** Card shows class data, series string and actions from the When/Actions table. “Where” from the URL is the clickable link (`http`/`https` only) and the Copy button.
- **AC-3.24** The client’s open reminders are displayed in the next unmarked class and in the current one; the tick closes them as in AC-2.27.
- **AC-3.25** "Past": `done` class, `attended` participation, `billable` = true. “Not coming”: `done` class, `no_show` participation, `billable` = true with the “do not write off” switch. The buttons are visible from `starts_at`; previously only through the confirmation menu. Written by `lesson_changes` (`marked`).
- **AC-3.26** After attendance is marked, show a “What we covered and assigned” field and save it in `notes` with `lesson_id`. Show the note in the lesson details and in the client timeline below that lesson. Offer “Remind me before the next lesson” in the same place.
- **AC-3.27** "Change the mark": "Not come" or "Remove the mark" (→ `scheduled`, → `expected`); spelled `lesson_changes`.
- **AC-3.28** "Confirm" → `confirmed`, "Remove Confirmation" → `scheduled`; both write `lesson_changes`.
- **AC-3.29** "Edit" (service, duration, price, "Where"): for a class from the series - with the question "Only this / This and the following" (AC-3.11-3.13). The price change updates the `price_kopecks` participation if the class is not yet paid (Payment Rule – Scenario 4).
- **AC-3.30** "Delete" is available only for a one-time class with the status of `scheduled`/`confirmed`, with confirmation; the class series item is not.

#### F. Deferral and cancellation

- **AC-3.31** Rescheduling accepts a new date, time, and duration, runs the AC-3.4 checks, and warns about overlaps. For a series, offer a scope choice. Update `starts_at` on the existing lesson, change `confirmed` to `scheduled`, and record `lesson_changes` (`rescheduled`, from/to).
- **AC-3.32** Require the cancellation actor. Offer billing only for late client cancellations (AC-3.43). Save `cancelled`, `cancelled_by`, `cancel_kind = manual`, the optional reason, cancelled participation, and the final `billable` value.
- **AC-3.33** With “This and following lessons”, cancel the current lesson according to AC-3.32 and end the series from the next day according to AC-3.15.
- **AC-3.34** Offer “Restore” for canceled lessons dated today or later. Set the lesson to `scheduled` and participation to `expected`, set `billable` to true, clear cancellation fields, and record `lesson_changes` (`restored`). Hide this action for past lessons.
- **AC-3.35** Cancelled by the client class can be changed to "write / do not write off" in the lesson details.

#### G. Communication with the client record

- **AC-3.36** Client Tape: Classes (one line: Date · Service and Duration · Status) with ≤ date today, `lesson_changes` events and lesson notes below the line. The "Occupation" filter only shows them. Future classes are not included in the timeline.
- **AC-3.37** Client summary shows the nearest lesson and on the line for each active series (“Watt, 18:00”) from the action menu of the series; without classes – the “Appoint a schedule” button.
- **AC-3.38** Customer archiving with active series or future classes requires confirmation of their completion (AC-3.15 from today and deletion of future one-time ones). A pause suggests a "skip period" for all client series, you can opt out.

#### H. Access and time

- **AC-3.39** All requests for classes, series and breaks are filtered by `user_id`; an alien `id` → 404. There's a test.
- **AC-3.40** Store timestamps in UTC and display times in the specialist’s time zone. When changing the profile time zone, warn that existing lessons keep the same instant and series will generate future lessons at their local time in the new zone.

### Outside of scenario 3

- Drag in Calendar (P1).
- Group classes - Scenario 7; online recording - Scenario 8.
- Payments, debts, and package debits are Scenario 4; only the `billable` flag.
- Recording, postponement and cancellation message templates - Scenario 6.
- Customer time zone, synchronization with Google/Yandex Calendar, classes through midnight.
- Repeating “once every two weeks” is an open question.

## Confirmed design refinements (2 December)

[Calendar, lesson panel and cancellation artboards](https://claude.ai/artifact/8cXNPY9G4fL1Tr9EWLwJAe)

- **AC-3.41** In the panel of a past unmarked lesson, show Completed as the full-width primary action, with No-show and Canceled underneath. Keep Reschedule in the overflow menu.
- **AC-3.42** For future lessons use one primary action: Confirm, or Reschedule once confirmed, plus up to two secondary actions.
- **AC-3.43** Canceled opens an inline form. Select Client or Me. For a client select advance notice or late notice, using the configured threshold (default 24 hours). For late notice show the charge toggle and resulting balance. The December artboard starts with the toggle on. The source schema sets the workspace default to off, so the final initial toggle value and settings scope remain open (see AC-4.30–AC-4.32). Specialist cancellations are non-billable and offer Set a new time. The optional reason appears in client history. Provide Back and Cancel lesson.
- **AC-3.44** “Где” accepts a link or address. Show call links with a copy action, and addresses with a maps link. A default place on the service prefills new lessons.
- **AC-3.45** The desktop lesson panel is 400 px wide on the right without a dimmed scrim. Dim other lesson cards to 40%. Clicking another lesson switches the panel. Let the notes area fill the remaining panel space.
- **AC-3.46** Above the grid show the status legend, lesson count and unmarked count. When applicable show unmarked names with a Mark action.
- **AC-3.47** Show the current time on weeks containing today. Use a time label, a solid line for today and a dashed line across the other columns. Update it as time advances.
- **AC-3.48** Show today on a full-width graphite tile and mute nonworking days. Click a day heading to open its day view, with a hover highlight and tooltip.
- **AC-3.49** Show lesson blocks as name and “time · subject”, or “time · canceled” for canceled lessons. Use 1 px insets, subtle grid lines, and hatching without strikethrough for canceled lessons when displayed.

AC-3.19 still governs canceled-lesson visibility. The demo supplies a toggle even though the weekly artboard depicts a visible cancellation. A reschedule updates the existing lesson and records its history (AC-3.31).
