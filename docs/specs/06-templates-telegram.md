# Scenario 6. Message templates and Telegram bot

Purpose – Customers receive reminders and notifications of changes without manual mailing. If the client does not connect the bot, the specialist sends the finished text in one click.

## Decisions

| Question | Resolution |
| --- | --- |
| What a bot. | One common service bot. Messages signed in the name of the specialist |
| Linking a client | A personal link from the card; the client clicks “Connect” in the bot is consent to the messages. When contacted, a link is made to him |
| Automatically to the customer | Reminder of the lesson (default for 24 hours; you can 2 hours, both or turn off), notifications of postponement and cancellation |
| On the client button. | A reminder of the payment. There are no automatic reminders of debt. |
| Reminder buttons | "I will" / "I can't." "I can't" informs the specialist, the lesson is not canceled. |
| Teacher | Reminder to close the day, "the customer can't," morning summary (defaulted) |
| Templates. | One template per message type, the text is edited, there are variables and "Reset." There are no client templates. |
| Without the bot | “Copy text”, “Open in Telegram”, “Open in WhatsApp” with a filled template |
| Quiet hours | 22:00–09:00 in the specialist’s time zone. Send at 09:00 and skip any reminder that would arrive too late. |
| Delivery failure | The client blocked the bot - a note in the card and the offer to send manually |

## Linking a client

1. In the client record button "Invite in Telegram". The addressee is the one who leaves the reminders (`getRecipient` from scenario 2): the contact person, if any, otherwise the client himself.
2. The dialog shows a personalized link with “Copy link” and “Copy invitation” actions. The invitation includes the link. If the client record includes a phone number, show “Open in WhatsApp” below.
3. The client opens the link, the bot writes: “Anna Smirnova invites you to receive reminders about classes.” By clicking “Connect”, you agree to the data processing policy” and the “Connect” button.
4. After clicking on the card: "Telegram connected · @username", the event in the timeline. The bot says, "Ready!" Class reminders will come here.”

The link is one-time and valid for 30 days; a repeated invitation creates a new one. A single Telegram account can be linked to multiple clients, such as the parent of two students; messages are sent to each individual. You can untie from the card (“Disable Telegram”) or from the client’s side by the /stop command.

## Linking a specialist

In onboarding (Scenario 1) and in →’s “Telegram” Settings, a specialist connects their account to the same bot via their link. Without this, there is no reminder to close the day, “the client cannot” and a summary. If the specialist refused in onboarding, the “Connect” button remains in the settings.

## What is sent and when

| A message. | Who? | When | Buttons |
| --- | --- | --- | --- |
| Reminder of the lesson | Client | For 24 hours and / or for 2 hours - by setting | "I will" / "I can't" |
| Postponement of lesson | Client | Immediately after saving, if marked "Notify the customer" | — |
| Cancel the lesson | Client | Immediately after saving, if marked "Notify the customer" | — |
| Reminder of payment | Client | On the button in the card or in the list of debtors | — |
| The customer pressed "I can't." | Teacher | Right away. | "Open a lesson." |
| Close the day | Teacher | At the tuned time (Scenario 5) | “Close the day” |
| Morning report | Teacher | At 8:00 by default, if enabled | "Open the Main" |

In the transfer and cancellation modals (scenario 3) – checkbox “Notify the customer”: enabled if the client has a Telegram connection; if not connected – after saving the toast “Customer is not connected to Telegram” with the button “Copy the message”.

## Templates.

Settings → “Message templates” lists Invitation, Lesson reminder, Rescheduling, Cancellation, and Payment reminder. Each has a text field limited to 1,000 characters, variable chips that insert at the cursor, a preview with example values, and a “Reset” button. Highlight unknown variables and block saving until they are fixed. Specialist messages are fixed in the MVP.

Variables: `{получатель}`, `{ученик}`, `{дата}`, `{время}`, `{услуга}`, `{сумма}`, `{преподаватель}`, `{ссылка}` (invitation only).

Default texts:

- **Invitation:** “Hello, {получатель}! This is {преподаватель}. To get lesson reminders in Telegram, open this link: {ссылка}”
- **Lesson reminder:** “Hello, {получатель}! A reminder that {услуга} ({ученик}) is on {дата} at {время}. {преподаватель}”
- **Rescheduling:** “Hello, {получатель}! Your {услуга} lesson ({ученик}) has moved to {дата} at {время}. {преподаватель}”
- **Cancellation:** “Hello, {получатель}! Your {услуга} lesson ({ученик}) on {дата} at {время} has been canceled. {преподаватель}”
- **Payment reminder:** “Hello, {получатель}! A quick reminder that {сумма} is due for lessons ({ученик}). Thank you! {преподаватель}”

When the recipient and student are the same person, automatically remove “({ученик})” and the space before it.

## Without the bot

The “Send Manual” button is in the lesson details, the client record, the list of debtors and in the toast after the transfer or cancellation. She opens the page with the ready-made text on the template and three actions:

- "Copy the text";
- “Open in Telegram” – a window to “share” Telegram with the text;
- “Open in WhatsApp” – chat by number from the card with text (if there is a number).

The text can be corrected right before sending; this edit is not saved in the template.

## Client replies

- “I will” – the participant of the lesson badge “confirmed”, the bot replies “Thank you, see you!”.
- “I can’t” – badge “can’t”, notification to the specialist; bot responds “Told to the specialist, you will be contacted”. The lesson remains on the schedule, the decision is up to the specialist.
- The buttons work until the lesson begins; later, the bot replies, “The lesson has already begun.”
- Any other text is an auto-response: "I'm just sending reminders." Write directly to the specialist.”

## Quiet hours and delivery

- From 22:00 to 9:00 on the waist of the specialist, nothing is sent: the message waits until 9:00.
- Skip a reminder if fewer than 30 minutes remain before the lesson after shifting it for quiet hours. Store the `skipped` status.
- The lesson has been postponed or canceled, and the reminder is still in the queue - it is recounted or removed.
- Telegram error "bot blocked" - the binding becomes "disabled", in the card marked "Messages are not delivered" and the button "Send manually".
- Temporary errors (limits, network failures) - up to 3 repetitions with pause.
- In the client's tape - the events "Reminder sent" and "Not delivered."

## Edge cases

| Situation | Behavior |
| --- | --- |
| Invitation link reopened after connection | Bot: "You're already connected." |
| The link expired. | Bot: "The link is outdated, ask for a new one from the specialist" |
| The link was sent to another person. | The one who clicked first will get attached; the specialist sees @username and can untie |
| One parent, two students | One Telegram binding to two cards, messages for each student |
| Changing the series "this and the next" | One message with a list of up to 5 upcoming new dates, not reported to class |
| The lesson was created in less than 24 hours | Reminder for 24 hours is not created, for 2 hours - by setting up |
| The client was archived. | All scheduled messages are being removed. |
| The template removed all variables. | Allowed, text leaves as is. |
| Amount in payment reminder | Current debt; with debt 0, the button is inactive |
| Group session (P1) | Each participant has their own message. |
| The specialist did not connect Telegram | Messages to the specialist are not created; in the settings of the prompt |
| Time and dates in the message | In the time zone of the specialist, the format "December 2, SR" and "10:00" |

## Implementation notes for agents

The bot token is only in the environment variables, never in the repository. Telegram Bot API, a webhook with a secret title. We store only `chat_id` and `username`; the moment of consent is the binding time.

### Data model

**`telegram_links`**

- `id, workspace_id, subject_kind (client | user), client_id null, user_id null, chat_id bigint, username null, status (active | blocked | unlinked), linked_at, updated_at`; unique `(subject_kind, client_id, user_id, chat_id)`

**`telegram_invites`**

- `id, workspace_id, subject_kind, client_id null, user_id null, token_hash, expires_at` (30 days), `used_at null`

**`message_templates`**

- `id, workspace_id, kind (invite | lesson_reminder | lesson_moved | lesson_cancelled | payment_reminder), body text ≤ 1000, updated_at`; no string – default text

**`workspace_settings`**— add `reminder_24h bool default true, reminder_2h bool default false, morning_digest_enabled bool default false, morning_digest_time time default '08:00', quiet_from time default '22:00', quiet_to time default '09:00'`.

**`outbound_messages`**– queue and magazine

- `id, workspace_id, kind, client_id null, lesson_id null, link_id, body` (render at the time of sending), `scheduled_at, status (queued | sent | failed | skipped | cancelled), attempts int, last_error null, telegram_message_id null, dedupe_key unique, created_at, sent_at null`

**`lesson_participants`**— add `confirmation (null | confirmed | declined), confirmation_at null`.

### Logic

- `renderTemplate(kind, ctx)` substitutes variables. An unknown variable blocks saving the template. When the recipient and student are the same, an empty `{ученик}` removes “({ученик})”.
- Call `scheduleLessonMessages(lessonId)` when a lesson is created, changed, or canceled. Calculate reminder times, apply quiet hours, upsert using `dedupe_key` (`lesson:{participantId}:24h`), and remove obsolete reminders.
- `applyQuietHours(at, tz, settings)` enforces the rule that a reminder must go out at least 30 minutes before the lesson.
- Once a minute, the worker takes `queued` messages with `scheduled_at ≤ now` (`FOR UPDATE SKIP LOCKED`), renders the message, calls `sendMessage`, and records the status. On 403, mark it as `blocked`. On 429 or 5xx, retry up to three times with a delay.
- Webhook: `/start <token>` shows the invitation and a “Connect” button. `callback_query` handles linking and the “I’ll attend” and “I can’t make it” responses. `/stop` sets `unlinked`. Reply automatically to other text.
- `buildManualMessage(kind, ids)` returns the text and links for manual delivery (`t.me/share/url?text=…`, `wa.me/<phone>?text=…`).

Unit tests cover the quiet-hour boundaries at 22:00 and 09:00, skipping late reminders, recalculating after rescheduling, rendering when the recipient is the student, and deduplication.

### Routes

| Route. | What? |
| --- | --- |
| `/settings/templates` | Message templates |
| `/settings/notifications` | Reminders to customers, summaries, quiet hours, close the day (Scenario 5) |
| `/settings/telegram` | Connecting the Telegram specialist |
| `POST /api/telegram/webhook` | Webhook Bot, Checking Secret Header |
| `/api/jobs/send-messages` | Worker queues (cron once per minute) |

Server actions: `createTelegramInvite, unlinkTelegram, saveTemplate, resetTemplate, sendPaymentReminder, buildManualMessage, saveNotificationSettings`.

### Acceptance criteria

#### A. Connection.

- AC-6.1 "Invite to Telegram" creates a one-time 30-day link for the addressee of `getRecipient`; the old unused link of this client ceases to work.
- AC-6.2 At the link, the bot shows the specialist's name, the link to the policy and the "Connect" button; after clicking, `telegram_links` is created, in the "Telegram connected · @username" card, in the event tape.
- AC-6.3 Exhausted or used link – understandable message of the bot, binding is not created.
- AC-6.4 One `chat_id` can be linked to multiple clients.
- AC-6.5 “Disable Telegram” in the card and `/stop` in the bot translate the binding to `unlinked`, the client’s queue is removed.
- AC-6.6 Teacher connects his Telegram in onboarding or in `/settings/telegram`.

#### B. Sending.

- AC-6.7 Reminders are created by settings of 24 h/2 h for each participant with active binding.
- AC-6.8 Postponing and canceling a lesson with the “Notify the Customer” checkbox puts a message immediately; reminders are recounted or removed.
- AC-6.9 Changing the "This and Next" series gives one message with a list of up to 5 dates.
- AC-6.10 Payment Reminder is available for debt > 0 and sends the current amount of debt.
- AC-6.11 Quiet hours are 22:00–09:00 in the specialist’s time zone. Shift affected reminders to 09:00. If fewer than 30 minutes remain before the lesson after the shift, set the reminder to `skipped`.
- AC-6.12 Repeating the same message does not create a double (`dedupe_key`).
- AC-6.13 Customer Archives is filming its scheduled messages.

#### C. Answers.

- AC-6.14 "Budu" puts `confirmation = confirmed`, in the lesson the badge "confirmed".
- AC-6.15 "Can't" puts `declined`, the badge "can't", a notification to the specialist with the "Open lesson" button; the lesson does not change.
- AC-6.16 After the start of the lesson, the buttons answer “The lesson has already begun” and do not change anything.
- AC-6.17 The client's arbitrary text receives an auto-response.

#### D. Messages to specialists

- AC-6.18 Reminder to close the day goes by scenario 5 rules.
- AC-6.19 The morning summary is turned off by default; the included one leaves at the configured time and contains the number of lessons and the time of the first one.

#### E. Templates.

- AC-6.20 Five types of templates with default texts; edit, preview on the example, “Reset”.
- AC-6.21 Variable chips insert a variable into the cursor position; an unknown variable is highlighted and blocks the save.
- AC-6.22 Limits 1000 characters with a counter.
- AC-6.23 If the recipient and the student match, "({ученик})" is removed.

#### F. Manual shipment

- AC-6.24 "Send manually" opens the text by template, "Copy text", "Open in Telegram" and "Open in WhatsApp" (only if you have a phone).
- AC-6.25 Editing the text does not change the template.
- AC-6.26 After transferring or canceling from a client without a bot – a toast with “Copy Message”.

#### G. Delivery and reliability

- AC-6.27 403 from Telegram - `blocked` binding, marked "Messages are not delivered" in the card.
- AC-6.28 429 and 5xx - up to 3 reps with pause, then `failed`.
- AC-6.29 Every shipment and crash is visible in the customer feed.
- AC-6.30 Webhook without the correct secret header is rejected; the bot token does not fall into the repository and logs.

### Out of scope for the MVP

- Sending via WhatsApp, SMS and email (except manual links).
- His bot's at the specialist's.
- Templates for a separate client, mass mailings.
- Correspondence with the client within the service.
- Automatic reminders of debt.
- Images, files and voice messages.

## Confirmed design refinement (2 December)

- **AC-6.31** Call the section “Сообщения клиентам” and place it with Services and prices under My practice in the sidebar. Telegram linking is a block inside that section.

Automatic 24-hour and 2-hour client reminders are P1. Templates and the specialist’s digest remain P0. Keep reminder/queue acceptance criteria as the specification for their assigned phase. The current standalone bot answers three commands. Account linking, per-lesson reminders, delivery choices and the queue remain implementation work.
