# Scenario 2. Client record

The goal is to bring the client in 10 seconds and then see everything in one place: money, classes, notes. The card begins almost empty and is filled in the course of work, without becoming heavy. The schedule is the following scenario; from here, the “Appoint Schedule” button leads to it.

## First server client record

The first slice covers the authenticated list, the create dialog, opening a single record, and editing its basic fields. Only the name is required. The server normalizes the optional phone and Telegram fields and saves the optional text to `about_note`. A successful create records one `created` event and repeated requests with the same creation key open the same client. Every list, read and edit uses the owner from the server session. Direct access to a foreign client ID returns 404.

This covers the basic-field portions of AC-2.1, AC-2.12, AC-2.17 and AC-2.23, and AC-2.2–AC-2.4, AC-2.6, AC-2.8–AC-2.11 and AC-2.37 for client records. Contacts through another person, tags, duplicate hints, search, archive actions, and timeline notes follow separately. Real client data still requires the approved terms in AC-2.38.

## Decisions

It was agreed on November 30:

- Client and schedule are different scenarios; linked by the Save and Assign Schedule button.
- Only the name is necessary; from empty doubles we are protected gently - with hints, not with a ban.
- In the form of minimum actions: "Save and add more" does not close the form.
- A contact person (parent) is a switch in the same form. Messages leave via Telegram templates if the bot is not connected.
- Coincidence of → contact suggests opening an existing card.
- There is no default deletion - archive; history is saved.
- Card = cap, summary, note "About the client" and one event tape with filters. We don't show empty blocks.
- A note marked “Remind before the next class” is included in the MVP.
- Consent to the processing of customer data (including children) is the responsibility of a specialist, fixed in the terms of use.

## Creating a client

One modal, opens from three places: "+ Create → Client" in the header, the "Add Student" button on the empty main one, "+ Client" in the client list.

| Field. | Required | How does it work? |
| --- | --- | --- |
| Name. | Yes | One free field, 1-80 characters. Tip in the field: "For example: Masha, English, 7th grade." While a person is typing, under the field there are coincidences by name. |
| Telegram | No | Accepts `@masha`, `masha` and `t.me/masha` – saves the nickname without @. The caption under the field: “Without Telegram or phone will not be able to send messages on templates” |
| Telephone. | No | The mask is +7, but accepts other countries through the +. Any input (8,900..., 900..., with spaces) is given as +79001234567 |
| Communication through another person | No | Switch. Reveals: the name of the contact, who is (mom/dad/other), Telegram, phone. By default, the contact is marked “pays” and “receives reminders” |
| Note. | No | One line, saved as the first note "About the customer" |
| Tags | No | Condensed to + Tag; auto-addition input from existing tags |

The buttons below:

1. **Save** closes the dialog and opens the client record.
2. **Save and add another**- the form is cleaned and remains open; on top of the short "Masha added · Open". For the first day, when they bring 15-30 students in a row.
3. **Save and schedule** takes the specialist to the Schedule scenario with this client selected.

Verification of doubles is carried out at the input, before saving:

- **Matching Telegram details or client phone number** → show a prominent warning such as “This contact belongs to Masha Ivanova” with “Open her record” and “Create anyway” actions.
- **Coupled contact parent**(brothers and sisters with one mother) → calm prompt "This number is already listed at Petit (contact: mom)", without blocking - this is a normal situation.
- **only matched the name**→ under the field "Already: Masha · @masha\_k · 3 classes · Open". If the card does not have a single contact, the prompt says: “Already there is: Masha · no contact – can I supplement it?”

## Client list

Section "Customers" (at the tutor - "Students"). The main task of the list is to quickly find a person and immediately notice who does not have enough data.

**Client line:**

- The name, below it, is one distinctive detail: @telegram → phone → contact name ("via mom Olga") → grey "no contact".
- Tags (up to two can be seen, the rest are +2).
- The right-hand area will show the next lesson and the amount owed in later scenarios. It is empty in this scenario.
- The "pause" status is a muffled line with a label.

**Search**- one field by name, Telegram, phone and contact name. Register and e/e are not important; the phone is searched by numbers ("9001" finds +79001234567).

**Filters:**"Active" (by default: active and on pause), "Archive", "No contact", tags. Alphabetical sorting.

**Empty states:**

- There are no customers - illustration, "Add the first student" and button.
- The search found nothing - "Nobody found" + "Create a client "<request" with a false name.
- The archive is empty – one line is “Here will be the customers you’ve finished working with.”

## Client record

Four blocks from top to bottom; a block without data is not shown. Card - a separate page (on a wide screen you can panel to the right of the list - decide in the layout).

> The diagram "card diagram · 4 blocks + reminders" - in the original document "Mini CRM: Scenarios and MVP".

The diagram shows the order and content of the blocks of the working card, not the visual: composition and style - behind the layout.

### 1. Cap

- Name, status (active/pause/archive), tags.
- Customer contact and contact line: "Mom Olga · @olga\_k · pays, receives reminders."
- Three icon buttons with labels: **Message** opens the Telegram chat with the reminder recipient (templates are a separate scenario), **Create lesson**, and **Record payment**. The last two are enabled in the schedule and payments scenarios.
- Menu "...": Edit, Pause/Return, Archive, Delete (only if there is no history).
- If there is no contact, add a “Add Telegram or phone to send reminders” plaque with the “Add” button.

### 2. Summary

One or two lines without graphs: "Duty 3,000 ₽ · Package 5 of 8 · as follows: what 18:00 · schedule watts, what." Data are taken from the following scenarios. The new client has one button instead of a summary: **Assign schedule**.

Above the summary are open reminders (notes with a flag): “Do not forget: check the DZ by fractions ✓”. The tick closes the reminder.

### 3. "On the client"

A fixed note with constant knowledge about a person: purpose, level, features, requests. Edited by click right on the spot, up to 2,000 characters; the long folds up to 3 lines with "Deploy". Empty - one gray link "Add a note about the customer."

### 4. Ribbon

Everything that happened to the client is new from the top. Above the timeline: the field "New Note..." and the filters "All / Classes / Payments / Notes".

| Event. | What a line looks like | Appears. |
| --- | --- | --- |
| Note. | "December 12 · Note · did not make DZ, difficult with fractions ..." | in this scenario |
| Flag note | the same + icon "remind", after closing - "fulfilled" | in this scenario |
| Systemic | "November 30 · Client added", "... · Paused", "... · Returned from the archives" | in this scenario |
| Class. | “Dec 12 · Lesson 60 min · passed · paid” + note to the lesson under it | scheduler |
| Payment. | "December 10 · Payment of 6,000 ₽ · Transfer · from Mom" | pay-case |

Lines are one-line, details - by click. First 20 recordings, then "Show more."

### Notes.

Three species, all are one entity with different properties:

- **Ordinary**- from the field "New Note..." above the timeline. Enter - line transfer, "Save" or Ctrl/Cmd+Enter - save.
- **With “Remind me before the next lesson” selected** — the checkbox is below the field. The note appears in the client record header. Once the schedule scenario is implemented, it also appears in the next lesson’s details and in the morning digest. After it is resolved, it stays in the timeline like a regular note.
- **K class**(“what was passed, what was asked”) – is written at the mark of the lesson, is done in the schedule scenario; here we only lay the communication field with the lesson.

The note can be edited and deleted from the menu "..." on the line; deleted with the cancellation of "Return" within 5 seconds.

### Client statuses

- **Active**is the default.
- **Paused** — the client has temporarily stopped taking lessons, for example during holidays or after an injury. The list still shows the client, with muted styling.
- **Archived** — the client relationship has ended. The record is hidden from the client list and lesson pickers. Its history is preserved, and it can be restored with one action.
- **Deletion**- only for the card without classes and payments (erroneously created double), with confirmation. For the rest, the item is inactive with the prompt "Customer has a story - transfer to the archive."

## Edge cases

| Where | Situation | What the user sees | Resolution |
| --- | --- | --- | --- |
| Form | Two kids from one mother. | Tip: "Petie's number is already listed (contact: mom)" | We don’t block it; every child has their own contact with the same data. Common "family" - in v2 |
| Form | Telegram inserted a link or with @ | The field turns itself into a nickname. | Inadmissible symbols → error "Nick - Latin, numbers and \_, from 5 characters" |
| Form | Phone in any format (8,900..., 9001234567, with brackets) | After leaving the field, beautiful format +7 900 123-45-67 | Store +79001234567; foreign numbers via "+" are allowed |
| Form | Closing the dialog after entering data | “Discard this client?” with “Leave” and “Stay” | An empty form closes without prompting. |
| Form | Double Click on Save, Slow Internet | The button is locked with the spinner | One client, not two. |
| Form | Contact person included, but no contact | "Add Telegram or Mom's phone, otherwise the reminders will go to the student" | You can save the contact name when the switch is switched on. |
| Form | Reminders are not marked by anyone (remove the tick from the contact) | — | Reminders go to the client himself; if he has no contact, to no one, and the card shows the "Add Contact" plaque. |
| Card. | “Write” without Telegram, only with a phone | Menu: "Open Telegram by number", "Copy the number", "Call" (on the phone) | Chat by number will not always open - this is the settings of the recipient |
| Card. | Note inserted from the messenger with line transfers | Transfers are saved; in the timeline - the first line with "..." | Up to 2,000 characters, the counter appears after 1,800 |
| Card. | Deleted the note by accident. | Toast "Note removed · Return" 5 seconds | Soft removal |
| Card. | Note with a checkbox, but no classes (pause, not yet scheduled) | A reminder hangs in the card cap | Until it's ticked. |
| Status. | Archiving a client with future classes | "Masha has 6 future classes - cancel them?" | Implemented in the schedule scenario; there is also a pause with future classes |
| Status. | Want to remove a customer with a history | The item is inactive, a hint about the archive | History = at least one lesson or payment. Notes do not count. |
| Search | Looking for a client from the archives. | Upon request, the archives are displayed at the end of the list with the label “in the archive” | You can return directly from the card. |
| Rights. | The user substituted the id of another client | 404 | Each request is filtered by owner. |

## Implementation notes for agents

We work in the same way as in scenario 1: first the data schema and its proofreading, then one block of criteria. Technical requirements - from scenario 1, there are only additions. It is assumed that scenario 1 has already been implemented.

### Scenario data model 2

**`clients`**

- `id` uuid · `user_id` uuid → `users` · `name` text, 1–80 · `name_normalized` text (trim, lower case, e→e, spaces closed)
- `phone_e164` text, nullable · `telegram_username` text, nullable, without @, `^[A-Za-z0-9_]{5,32}$`
- `about_note` text, nullable, ≤ 2000 · `tags` text\[\], ≤ 10 pieces, each 1–30
- `status` enum: `active` | `paused` | `archived`, default `active` · `archived_at` timestamptz, nullable
- `created_via` enum: `manual` | `booking` (second for future online recording) · `created_at`, `updated_at`
- Indices: (`user_id`, `name_normalized`), (`user_id`, `phone_e164`), (`user_id`, lower(`telegram_username`))

**`client_contacts`** — contact person. The MVP supports at most one per client.

- `id` uuid · `client_id` uuid, unique · `name` text, 1–80 · `role` enum: `mom` | `dad` | `other` · `role_other` text, nullable
- `phone_e164`, `telegram_username` – `clients` · `is_payer` bool, default true · `receives_reminders` bool, default true

**`notes`**

- `id` uuid · `user_id` uuid · `client_id` uuid · `lesson_id` uuid, nullable (external key will add schedule script)
- `body` text, 1–2000, line transfers saved · `remind_next` bool, default false · `resolved_at` timestamptz, nullable
- `deleted_at` timestamptz, nullable (soft removal) · `created_at`, `updated_at`

**`client_events`**- System Events of the Ribbon

- `id` · `client_id` · `type` enum: `created` | `status_changed` · `payload` jsonb (`{"from":"active","to":"paused"}`) · `created_at`
- Classes and payments in this table are not written: the timeline is collected from `client_events`, `notes` and later from the tables of classes and payments.

Common functions to be used by the following scenarios:

- `getRecipient(client)` - contact `receives_reminders`, otherwise the client himself; returns the name, Telegram, phone or `null`, if there is no one to write.
- `hasHistory(client)` - whether there are classes or fees. There is always `false` in this scenario, and scenarios 3–4 will complement it.
- `normalizePhone(input)`, `normalizeTelegram(input)`, `normalizeName(input)` - with unit tests on examples from the criteria.

### Routes

| Route. | Screen. |
| --- | --- |
| `/clients` | List; `q`, `status=active\|archived`, `no_contact=1`, `tag=` parameters are stored in the address |
| `/clients/[id]` | Client record |
| "New Client" modal | Opens on top of any page from + Create, with an empty main and from the list |
| Editorial | The same form filled in with data |

### Acceptance criteria

#### A. Creation and editing

- **AC-2.1** The modal opens from three locations, focusing right in the name field. The words “student/client” in headers and buttons are by profession of the user.
- **AC-2.2** The name is necessarily, cropped at the edges, 1-80 characters. All other fields are optional.
- **AC-2.3** Telegram: `@masha_k`, `masha_k`, `t.me/masha_k`, `https://t.me/masha_k` → is saved by `masha_k`. Does not fit under `^[A-Za-z0-9_]{5,32}$` → error by field.
- **AC-2.4** Phone: `8 900 123-45-67`, `+7 (900) 123-45-67`, `9001234567`, `79001234567` → `+79001234567`. The number with + and 8-15 digits is saved as is. Otherwise it's a mistake. Showed as `+7 900 123-45-67`.
- **AC-2.5** Communication Through Another Person Switch reveals contact fields; contact name when switched on is mandatory; “pays” and “receives reminders” are enabled by default. Turning off the switch when editing removes the contact.
- **AC-2.6** Note from the form is saved in `about_note`.
- **AC-2.7** Tags: up to 10, auto-addition from the tags of that user's other customers; "Engle" and "English" are one tag.
- **AC-2.8** "Save" → transition to `/clients/[id]`. "Save and add more" → form cleared, focus in name, toast "<name> added(a) · Open". "Save and Assign Schedule" is hidden until a schedule script is implemented.
- **AC-2.9** Double-click or repeat query does not create a second client (the button is blocked + the idempotence key on the query).
- **AC-2.10** Closing the input modular (cross, Esc, click off) asks "Do not save?"; the empty one closes immediately.
- **AC-2.11** Creation writes `client_events` with `type` = `created`.
- **AC-2.12** Editing is the same form with the same rules and double checks, excluding the client himself; the button is one – Save.

#### B. doubly

- **AC-2.13** Verification is carried out when entering with a delay of 300 ms and only for customers of this user, archival included (with the label "in the archive").
- **AC-2.14** Phone or Telegram coincided with the contact of another **client**→ warning with "Open Card" and "It's Still Create"; until the second is pressed, "Save" is inactive.
- **AC-2.15** Coincided with **contact person**of another client (or the contact of the parent coincided with someone else's) → information line "Number already indicated at Petit (contact: mom)", saving is not blocked.
- **AC-2.16** matched `name_normalized` → under a field of up to 3 matches: name · distinguishing part or "no contact - can I supplement it?" · "Open". Preservation is not blocked.

#### C. List.

- **AC-2.17** Line: name; priority detail @telegram → phone → "via <role> <name>" → "no contact" (gray); up to 2 tags + "+N"; client on pause muffled with the tag.
- **AC-2.18** Search by name, nick, phone (from 3 digits, by rowing numbers) and contact name; excluding register and e/e.
- **AC-2.19** Filters: "Active" (active + pause, by default), "Archive", "No contact" (no phone and Telegram neither the client nor the contact), tags (any of the selected). Filters and search live in the address of the page.
- **AC-2.20** When searched in "Active" archival matches are shown at the end with the label "in the archive".
- **AC-2.21** Alphabetical sorting with Russian collation; server loading of 50 when scrolling; 500 clients work without noticeable delays.
- **AC-2.22** Empty states: no customers / search found nothing (with the button "Create "<request>", name is substituted) / empty archive.

#### D. Card.

- **AC-2.23** Header: name, status, tags, customer contacts, contact line marked "pays" / "receives reminders".
- **AC-2.24** "Write" takes the recipient from `getRecipient`: there is a Telegram → opens `https://t.me/<ник>` in a new tab; only the phone → menu "Open Telegram by number" (`https://t.me/+79001234567`), "Copy number", "Call" (`tel:`); the recipient no → button is inactive with a hint.
- **AC-2.25** "Create a Class", "Claim Payment", "Appoint a Schedule" and the summary block are hidden until the relevant scenarios (function flags in the config) are implemented.
- **AC-2.26** There is no contact → plaque "Add Telegram or phone..." with the button opening the edit with a focus in the Telegram field.
- **AC-2.27** Open reminders (`remind_next` = true, `resolved_at` is empty, not deleted) are shown above the summary; ticks `resolved_at`, the reminder disappears, in the timeline the note is marked "completed".
- **AC-2.28** “About the Client”: editing by click on the spot, saving by loss of focus or Ctrl/Cmd+Enter, Esc – cancellation; longer than 3 lines – folded with “Deploy”; empty – the link “Add a note about the client”.

#### E. Tape and notes

- **AC-2.29** Ribbon = `client_events` + undeleted `notes`, decreasing by `created_at`, 20 entries with "Show more" (pagination by cursor).
- **AC-2.30** Filters tape "All / Occupations / Payments / Notes"; "Occupations" and "Payments" so far show the empty state of "No Occupations yet" / "No Payment yet."
- **AC-2.31** New note: field above the timeline, Enter - transfer, Ctrl / Cmd + Enter or "Save" - saving; checkbox "Remind before the next lesson"; empty (from spaces) can not be saved; saved immediately appears first in the timeline.
- **AC-2.32** Notes Menu: "Edit" (including checkbox), "Delete" - puts `deleted_at` and shows the toast "Return" for 5 seconds.
- **AC-2.33** Line transfers are saved, the text is displayed screened (no HTML from the input); in the timeline - the first line with "..." The symbol counter appears after 1,800.

#### F. Statuses

- **AC-2.34** "Pass" / "Return" and "Into the archive" / "Return from the archive" change `status` (and `archived_at`) and write `client_events` with `status_changed`.
- **AC-2.35** "Delete" is only available if `hasHistory` = false; confirmation "Delete <name>?" This cannot be canceled; deletion removes the customer, contact, notes, and events, then goes to the list. Otherwise, the item is inactive with a hint about the archive.
- **AC-2.36** Archive clients do not return from the client selection function for other screens (contract for scripts 3-5).

#### G. Access.

- **AC-2.37** Every request for clients, contacts and notes is filtered by the current user's `user_id`; someone else's `id` → 404. There's a test for that.
- **AC-2.38** Include a clause in `/terms` stating that the specialist is the data controller for their clients’ personal data and is responsible for obtaining consent, including consent from the legal representatives of minors. The service processes data on the specialist’s behalf. A lawyer provides the final wording. Increment `terms_version` when the text changes.

### Outside of scenario 2

- Import of customers from the table and export.
- Combination of two cards, “family” with a common parent, more than one contact person.
- Files and photos in the card, their fields.
- Message templates are a separate script; here "Write" just opens the chat.
- Classes, series, packages and payments - scenarios 3-4.
