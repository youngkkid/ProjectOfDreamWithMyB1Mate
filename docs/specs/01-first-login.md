# Scenario 1. First sign-in

The specialist should be able to go from the email to the home dashboard in three minutes, with at least one service configured. Steps that are optional for the first lesson can be skipped and completed later.

## First server milestone

**Outcome.** An invited specialist receives an email, confirms sign-in, saves a profession and first service, signs out, and signs in again to find the same service in their own workspace. The milestone ends once this service and progress survive a fresh session. The rest of Scenario 1 remains part of the MVP.

### Operator and specialist flow

1. An authorized operator uses a protected internal operation to issue an invitation for a test specialist's first name, last name and email. Use the existing operator authorization model (`is_admin`), store the invitation and seven-day expiry, and send the invitation email. Record delivery status in `email_log`. The internal operator form at `/operator/invitations` shows the result from `email_log`. The full tester dashboard and public beta request workflow follow later.
2. The specialist opens `/invite/[token]` from the email. Show the confirmation form with the invited email locked and the name prefilled and editable. A GET can record the first open time. It must leave the invitation redeemable and create neither an account nor an authenticated session. On «Войти», submit the name and required consent by POST. The server verifies the token, records the consent version, accepts the invitation and creates the first session as one successful redemption. An invalid, expired, used or revoked invitation must leave the visitor signed out.
3. Save the profession via Next and save at least one valid service on the server. Validate the existing service rules, including a nonblank name of 1–80 characters, an integer duration of 5–480 minutes and an explicit whole-ruble price of zero or more. Apply the existing conditional group-capacity validation if the group format is selected. Persist the saved progress. The workspace at `/onboarding/hours` displays the saved services and identifies working hours as the next step. Keep unfinished onboarding resumable. Saving the service alone does not set `onboarding_completed_at` or `onboarding_step = done`.
4. Sign out of the current session. Request a new sign-in email from `/login` using the same address. Open the link to `/auth/verify?token=…`, then click «Войти». GET displays confirmation. POST consumes the link once, creates a 30-day session under the existing cookie policy, and returns the specialist to the saved step or their workspace as appropriate. Sign-in links expire in 15 minutes. A resend after the existing cooldown invalidates outstanding unused sign-in links.

### Existing acceptance criteria in this milestone

| Scope | Criteria |
| --- | --- |
| Operator invitation and authorization | AC-1.1 for creation, expiry, email and delivery record. Apply the authorization intent of AC-1.8 to the protected operation. The admin pages and their routing are deferred. |
| First redemption | AC-1.9, AC-1.11–AC-1.15. Cover the expired-invitation rejection in AC-1.10. The admin notification for a new invitation is deferred. |
| Profession, service and progress | AC-1.16–AC-1.20. Apply AC-1.24 to the included steps. AC-1.25 remains for complete onboarding. |
| Returning sign-in and logout | AC-1.26–AC-1.31, including the same public response for known and unknown emails, the registered-account email path, resend and single-use redemption. The unknown-email beta-request letter in AC-1.27 follows the beta request workflow. Apply AC-1.32 to the current session. Sign-out on all devices is deferred. |

### Observable acceptance checks

| Test | Expected result |
| --- | --- |
| Operator issues an invitation for specialist A. Repeat the request without operator authorization. | The authorized action queues an invitation email for A. The controlled inbox receives a link and the delivery result is recorded. The unauthorized request creates no invitation and sends no email. |
| In a fresh browser session, open the invitation link twice before confirmation. Try opening a returning sign-in link the same way. | The confirmation remains usable. Each GET leaves the token unconsumed and the visitor unauthenticated. A protected page still requires sign-in. |
| With a valid invitation, enter the required name and consent, then click «Войти». Confirm a valid returning sign-in link separately. | The first POST accepts the invitation and creates exactly one account/session. The returning sign-in POST starts a session for the same account. Each successful redemption makes its link unusable. Missing name or consent prevents invitation redemption. |
| Try an expired invite, an expired sign-in link, a used link, and two concurrent confirmations of one valid link. | Expiry at seven days for invitations or 15 minutes for sign-in is enforced on the server. Expired and used links create no new session. At most one concurrent confirmation succeeds. |
| A saves a profession and a named service with a duration and price. Try a blank price and a zero price. A signs out, then follows a fresh sign-in link in a clean browser context. | The blank price is rejected and zero is accepted. The old session loses access after sign-out. The saved profession, service fields and onboarding progress are loaded from the server with no demo data in the new browser context. |
| Sign in as a different specialist B, then use the real service ID to make direct read and update requests for A's service. Recheck as A. | The server derives ownership from the authenticated session, rejects both requests and exposes no service data to B. The record remains unchanged for A. This is a milestone access check based on the `services.user_id` ownership model. |

### Later roadmap stages

- Finish the remaining Scenario 1 onboarding steps, settings, dashboard and full invitation and tester administration, including beta requests and revocation.
- Add a client and a one-off lesson, then recurring scheduling, attendance, Close day and payment/package workflows. See Scenarios 2–5 in the [specification index](README.md).
- Add message templates and the specialist's digest, then the P1 automatic client reminders. See [Scenario 6](06-templates-telegram.md). The standalone bot has its own existing demo.

The mail worker reads queued entries from `email_log`. It re-creates each 32-byte link token from a random message ID and a server-only key, and checks its SHA-256 hash against the current invitation or login token. The queue stores no URL or bearer credential. A session is capped at 30 days from sign-in, and the server records activity separately.

See the [server decisions and affected checks](README.md#first-server-milestone-dependencies) and the [local and test environment prerequisites](../../README.md#first-server-milestone).

## Working hours follow-up

AC-1.21 extends the server onboarding after the first service. `/onboarding/hours` starts with Monday–Friday, 10:00–20:00, and the time zone saved at registration. The specialist can adjust the week and select a time zone. The server validates clock times and requires each active interval to end later than it starts.

Saving writes one row per weekday and the time zone in the same transaction. Skipping writes the time zone and advances progress without changing stored working hours. Both actions set `onboarding_step = telegram`. Returning sign-in opens the digest step, with access to edit working hours and the saved services. Digest setup remains a separate step.

## Flow diagram

> The original “Mini CRM: Scenarios and MVP” document contains the “First sign-in: six steps and three link-error paths” diagram.

All error states in the flow occur before registration, during link verification. After verification, the specialist follows a linear flow and can skip the last two steps.

## Screen-by-screen flow

Six screens, only three are required: registration, profession, services. Onboarding progress is maintained after each step.

| Step | What the user sees and does | Required | What is saved |
| --- | --- | --- | --- |
| 0. Invitation (admin) | The admin adds a first name, last name, and email address. The system sends an email with an “Accept invitation” button. | Email | Invitation token, expiry, and “Sent” status |
| 1. Registration | The email is prefilled and read-only. The name is prefilled and editable. A checkbox records agreement to the terms and data policy. | Name and consent | Specialist account and consent date. Mark the invitation as “Accepted” and sign the specialist in without a password. |
| 2. Profession | Four cards are shown: Tutor, Trainer, Mentor, and Other. Selecting Other opens a “What do you do?” field. Select Next to save and advance. | Yes | Profession, which determines the UI vocabulary (“student” for tutors and “client” for everyone else) and suggested services. |
| 3. Services | Show 1–2 suggested services for the profession, with prices left blank. Each has a name, duration (30 / 45 / 60 / 90 minute presets or a custom value), a price in ₽, and a format (individual or group up to N people). Users can select “+ Add another service” or remove a service. | At least one service with a name, duration, and price | Services |
| 4. Working hours | Default to Mon–Fri, 10:00–20:00, with a toggle for each day. Detect the browser time zone and display it as text, such as “Moscow, UTC+3 · Change”. Explain that the hours are used for online booking and offer “Skip”. | No | Working hours and time zone. Save the time zone even if the step is skipped. |
| 5. Your reminders | “Get the daily digest in Telegram” opens the bot through a link with a token. The screen automatically changes to “Connected ✓”. The specialist can also select “By email” or “Later”. The option is available later in Settings → Notifications. | No | Digest channel (Telegram, email, or none) and the default delivery time, 08:00. |
| 6. Empty home dashboard | Show zero statistics and the three-item setup checklist for a client, a schedule, and sending a Telegram invitation to the client. The specialist digest connection is separate (AC-1.49 and AC-1.52). Keep the checklist until all three are complete (AC-1.50–AC-1.53). | — | Onboarding is marked complete. |

Preparation of services for step 3:

- **Tutor:** “Lesson” (60 min) and “Trial lesson” (30 min).
- **Trainer:** “Personal training” (60 min) and “Group training” (60 min, up to 10 people).
- **Mentor:** “Consultation” (60 min) and “Introductory call” (30 min).
- **Other:**one empty service 60 min.

## Edge cases

Each case here is a separate screen state for the layout. The rule for all mistakes is to say what happened and give one action that corrects it.

| Where | Situation | What the user sees | Resolution |
| --- | --- | --- | --- |
| Letter. | The letter went into spam or did not reach | Nothing. | In admin, the status is “sent/open/accepted” and “send again”; for beta, you can copy the link and send it to the messenger. |
| Reference | Invitation period (7 days) has expired | “Invitation is outdated” + “Request new” | The request comes to you in the admin, a new link with one click. |
| Reference | The link is already used | “You are already registered” + “Enter” | Mail on the entrance screen is pre-filled |
| Reference | Tester removed before registration | "Invitation withdrew" | No request button, only contact for communication. |
| Reference | The link was sent to another person. | Registered by someone else's mail | Mail is blocked, you can't change it; for beta, that's enough. |
| Reference | Opened in the built-in browser mail or Telegram on the phone | Regular registration | All onboarding screens are adaptive, from 360 px |
| Registration | Email anti-spam opened the link before the person | A page with a “Continue” button, not an instant login | A one-time link is spent only at the press of a button, otherwise the email scanner will “burn” it to a person. This includes invitations and entry links. |
| Registration | I didn't agree. | Checkbox is illuminated with the text “Necessary to work with customer data” | No account is created without consent. |
| onboarding | Closed the tab in the middle. | The next time you enter, the same step with the data already entered. | Progress is written to the server after each "Next" |
| onboarding | He wants to take a step back and change careers. | Back button. | Services he has already corrected are not erased; only untouched workpieces are replaced. |
| Services | He's doing a free trial. | Price 0 ₽ is shown as "Free" | 0 is the allowable price; an empty field is not |
| Services | The same service has a different price for different customers | “Price can be changed for a specific customer” | The price of the service is by default; the individual price lives in the series and participation |
| Services | Two services with the same name | Warning, but not prohibition | Distinguished by the duration in the lists ("Occupation · 60 minutes") |
| Working hours | The browser detects a different time zone, such as while traveling or using a VPN | Show the time zone with a “Change” action | Keep the account time zone fixed. If the browser later reports a different zone, show a banner such as “Calendar times are in Moscow time”. |
| The clock | Works after midnight (22:00-02:00) | You can't choose the end before the beginning. | In MVP not supported, the day ends at 23:59 |
| Telegram | No Telegram or opened from a computer without an application | QR code next to the button + “In the mail” | QR leads to the same bot link, scanned by phone |
| Telegram | Clicked "Connect" but did not press Start in the bot | The screen is waiting for “Open the bot and press Start” + “Miss” | Check the status once every 3 seconds; you can connect later in the settings |
| Mainstream | Skipped a watch and then turned on an online record | When included – modal with working hours | Without hours, the entry page is not published. |

## Signing in again

Passwordless Entry: A person enters mail and receives a link to log in. The session lasts 30 days, each device has its own.

1. Entry screen: mail field + "Get a link". There is no registration here - during beta only by invitation; under the form link "No invitation?" I want to go to beta” (see below).
2. After sending: “Check email name@...” + “Send again” (active in 60 seconds) + “Change email” + “Hasn’t arrived?” Check the spam.
3. The link from the email opens the page with the "Log in" button → log in. The link is disposable and lasts 15 minutes.
4. If the onboarding is not finished - immediately to the step where the person stopped.

| Situation | What the user sees | Resolution |
| --- | --- | --- |
| There's no mail among testers | Same "check mail" screen. | The letter still leaves, but with the text “There is no account with this mail, this is how to get into the beta” – we do not disclose on the screen who is registered. |
| The link has expired or has already been used | “Link is Outdated” + Post Field Prefilled | A new one-click link |
| I asked on my laptop, opened a letter on my phone. | Entrance takes place on the phone. | In MVP, devices are not linked; the letter prompts “Open on the device where you work” |
| The letter never comes. | "Send it again", a hint about spam | In the admin, you can see that the letter is gone; for the time of the beta, you can manually generate an entry link and send it to the messenger. |
| We need to get out. | →’s “Exit” and “Exit on all devices” settings | — |
| The mail's changed. | Email field in profile blocked | In MVP, you change mail through the admin. |

### Telegram in the settings

Settings → Notifications → block Summary of the day:

- Channel: Telegram (the “Connect” button with QR, after connecting – “@username · Disable”) or mail.
- Resume time, default is 08:00.
- If a person chose “Later” in onboarding, on the main one once, after the first closed day, a plaque “Get a summary in Telegram?” with a cross appears. Closed, we don't show anymore.

## Decisions

Decided on 30 November:

- Entrance - by link from the letter, without a password.
- Telegram is an onboarding step; if you refuse, connect in the settings.
- The invitation lives 7 days.
- At least one service in onboarding is required.
- On the entry screen is the beta application form.

### Beta access request

The form turns random visitors into a queue of testers, from which you choose who to invite.

1. → entrance screen "No Invitation"? I want to beta → form on the same screen.
2. Fields: post office, profession (Teacher / Coach / Mentor / Other), optionally “How many clients per month” (up to 10 / 10–30 / more than 30) and contact in Telegram; consent to data processing.
3. After sending, "Thank you!" We'll write it when we open the place.” The same answer when re-application and for the already invited mail - doubles in the adminka do not create.
4. Admin → tab "Applications": post, profession, number of customers, Telegram, date. Invite buttons (creates a tester and sends an invitation letter) and Reject buttons (no letter).

If there are a lot of applications, a contact on Telegram gives you a channel for a short call - that same interview on your card.

## Implementation notes for agents

Below is the specification for Codex/Claude Code: you can give it to the agent in parts, and then check the result by the criteria numbers. The sections above are for people, this is for code.

How to work:

1. First, the agent is given a "Data Model" - he makes the diagram and migrations. Read the plan with your eyes before you go any further.
2. Next, one block of criteria per task: “Implement AC-1.1-AC-1.6, here is the data model and technical requirements.”
3. Ready when each block criterion is checked by hand or test. Criteria numbers are written in the names of commits and tasks.

The stack has not yet been fixed: the requirements are written without reference to the framework.

## Scenario data model 1

Time is stored everywhere in UTC, money - in whole numbers in pennies, mail - in the lower register without spaces at the edges. Tokens in the database are only in hash form.

**`users`**- Specialist

- `id` uuid · `email` text, unique · `name` text · `is_admin` bool, default false
- `profession` enum: `tutor` | `trainer` | `mentor` | `other` · `profession_other` text, nullable
- `timezone` text, IANA (e.g. `Europe/Moscow`), is filled in from the browser when registering
- `onboarding_step` enum: `profession` | `services` | `hours` | `telegram` | `done` · `onboarding_completed_at` timestamptz, nullable
- `digest_channel` enum: `telegram` | `email` | `none`, default `none` · `digest_time` time, default `08:00`
- `telegram_chat_id` bigint, nullable · `telegram_username` text, nullable · `telegram_prompt_dismissed_at` timestamptz, nullable
- `terms_accepted_at` timestamptz · `terms_version` text · `created_at`, `updated_at`

**`invitations`**- Tester Invitations

- `id` uuid · `email` text · `first_name` text · `last_name` text
- `token_hash` text · `expires_at` timestamptz = sending + 7 days
- `status` enum: `sent` | `opened` | `accepted` | `revoked`; expired as determined by `expires_at`, no separate status
- `sent_at`, `opened_at`, `accepted_at`, `revoked_at` timestamptz, nullable · `resend_count` int · `user_id` uuid, nullable (after acceptance)
- `beta_request_id` uuid, nullable - if the invitation is created from the application

**`login_tokens`**- entry links

- `id` uuid · `user_id` uuid · `token_hash` text · `expires_at` = creation + 15 minutes · `used_at` timestamptz, nullable · `created_at`

**`sessions`**

- `id` uuid · `user_id` uuid · `expires_at` = creation + 30 days (extended with activity) · `last_seen_at` · `user_agent` text · `created_at`

**`services`**- Services

- `id` uuid · `user_id` uuid · `name` text, 1–80 characters · `duration_min` int, 5–480
- `price_kopecks` int, ≥ 0 (0 = "Free") · `format` enum: `individual` | `group` · `max_participants` int, nullable, 2–50, only for `group`
- `bookable_online` bool, default false · `archived_at` timestamptz, nullable · `created_at`

**`working_hours`**

- `user_id` uuid · `weekday` int, 1–7 (pn = 1) · `start_time`, `end_time` time, `end_time` > `start_time` · `enabled` bool

**`telegram_link_tokens`**

- `user_id` uuid · `token_hash` text · `expires_at` = creation + 15 minutes · `used_at`

**`beta_requests`**- bids for beta

- `id` uuid · `email` text, unique · `profession` enum as `users` · `clients_range` enum: `lt10` | `10_30` | `gt30`, nullable
- `telegram` text, nullable · `consent_at` timestamptz · `status` enum: `new` | `invited` | `rejected` · `created_at`

**`email_log`**- a journal of letters, you need adminka

- `id` · `to_email` · `kind` enum: `invite` | `login` | `login_unknown` · `status` enum: `queued` | `sent` | `failed` · `provider_message_id` · `created_at`

## Screens and routes

All pages, except those marked “publicly”, require a session; without it, a redirect to `/login` is required. A user with unfinished onboarding from any internal page gets to his `onboarding_step`.

| Route. | Screen. | Access. |
| --- | --- | --- |
| `/login` | Email input + "Get a link"; link "No invitation"? I want to go to beta" reveals the application form | publicly |
| `/login/sent` | "Check Email", resend in 60 seconds, "Change Email" | publicly |
| `/auth/verify?token=…` | Page with the "Login" button; Entry only by click (POST) | publicly |
| `/invite/[token]` | Check → Invitation Form or Error Screen | publicly |
| `/onboarding/profession` | 4 Profession Cards | session |
| `/onboarding/services` | List of services with blanks | session |
| `/onboarding/hours` | Working hours + time zone, "Miss" | session |
| `/onboarding/telegram` | Connecting Bot, QR, “By Mail”, “Later” | session |
| `/` | Main; in Scenario 1 - an empty state with a checklist | session, boarding passed |
| `/settings/notifications` | Channel and time of summation, connection / disconnection of Telegram | session |
| `/settings/profile` | Name, profession, time zone; read-only mail; "Get out," "Get out on all devices" | session |
| `/admin/testers` | Testers: Invitation Status, Last Entry, Send Again, Copy Link, Login Link, Delete | `is_admin` |
| `/admin/requests` | Beta applications: "Invite", "Reject" | `is_admin` |
| `/privacy`, `/terms` | Data Processing Policy and Terms of Use with Version Number | publicly |

## Acceptance criteria

Check each criterion by hand or by a test. The blocks below cover the full MVP. Use the [milestone scope](#existing-acceptance-criteria-in-this-milestone) for the first server implementation.

### A. Adminka and invitations

- **AC-1.1** Admin adds the tester (name, surname, mail) → is created by `invitations` with the status of `sent`, `expires_at` = now + 7 days, the letter with the reference `/invite/[token]` leaves, the entry appears in `email_log`.
- **AC-1.2** Adding the same email address again offers “Resend” and leaves the existing invitation as the only invitation.
- **AC-1.3** “Send Again” issues a new token (the old one stops working), extends the term by 7 days from the current moment, increases `resend_count`.
- **AC-1.4** "Copy Link" copies the valid invitation link without sending an email.
- **AC-1.5** Before registration, “Remove” marks the invitation as `revoked`. After registration, it blocks sign-in and closes all sessions while retaining the user’s data.
- The **AC-1.6** Login Link for a registered tester generates a `/auth/verify` link (15 minutes) and shows it for copying.
- **AC-1.7** : Invitation status (sent/open/accepted/expired/revoked), status of last letter from `email_log`, date of last entry.
- **AC-1.8** `/admin/*` pages for a user without `is_admin` answer 404.

### B. Registration by invitation

- **AC-1.9** Opening a valid `/invite/[token]` puts `opened_at` (if empty) and shows the form: mail blocked, name prefilled from the invitation, checkbox consent with links to `/terms` and `/privacy`.
- **AC-1.10** Token expired → screen “Invitation is outdated” with the button “Request new”; click creates a notification for the admin (the application to `/admin/testers` marked “requests a new link”).
- **AC-1.11** Invitation has already been accepted by the → “You are already registered” screen with the “Login” button leading to `/login` with pre-filled mail.
- **AC-1.12** Invitation revoked or token not found → screen “Invitation void” with contact for communication, without request button.
- **AC-1.13** Without a name or without consent, the form is not sent, errors are shown at the fields after pressing the button.
- **AC-1.14** Successful sending: `users` is created (time zone from the browser, `terms_accepted_at`, `terms_version`, `onboarding_step` = `profession`), → `accepted` invitation, session is created, redirect to `/onboarding/profession`. No password is requested anywhere.
- **AC-1.15** Submitting the form again, such as after a double-click or navigating back in the browser, does not create another user.

### C. onboarding

- **AC-1.16** Choose the profession and press Next to save `profession` and continue (AC-1.45). For Other, the “What do you do?” field is required and must be 1–60 characters.
- **AC-1.17** On first entry to Services, populate the profession-specific service presets above with blank prices.
- **AC-1.18** Each service is edited name, duration (chips 30 / 45 / 60 / 90 + its value of 5-480), price in rubles (whole ≥ 0), format; for a group - mandatory "up to N people" (2-50).
- **AC-1.19** "Next" is inactive until there is at least one service with name, duration and price; the last service cannot be removed (deletion button is hidden).
- **AC-1.20** "Back" from the step of services to the profession and the change of profession replace only intact workpieces; user-modified services remain.
- **AC-1.21** Working hours: by default Mon-Fri 10:00-20:00 is on, SB-S is off; the end can not be selected before the start; the time zone is shown by text with the ability to change from the list. “Missing” saves only the time zone.
- **AC-1.22** Telegram: “Connect” opens `t.me/<bot>?start=<token>` and shows the QR of the same link; the screen checks the status once every 3 seconds and after Start in the bot shows “Connected ✓ @username” and the “Next” button. `digest_channel` = `telegram`.
- **AC-1.23** "In the Mail" puts `digest_channel` = `email`; "Later" - `none`. Both lead to the main one.
- **AC-1.24** After each step, `onboarding_step` is stored on the server; re-entry at any time returns to the same step with the data already entered.
- **AC-1.25** After the last onboarding step, set `onboarding_completed_at` and `onboarding_step = done`. Open `/` with zero statistics, “Add first student” or “Add first client”, and the persistent checklist from AC-1.50–AC-1.53.

### D. Entrance by link

- **AC-1.26** `/login`: → mail is always redirected to `/login/sent`, the answer is the same for existing and non-existent mail.
- **AC-1.27** Mail is registered and not blocked by → email with `/auth/verify?token=…` link, period of 15 minutes. Email unknown → `login_unknown` letter "No account with this mail" with reference to the application form.
- **AC-1.28** On `/login/sent`, the “Send Again” button is active after 60 seconds; a new request renders previously unused links invalid.
- **AC-1.29** A GET request to `/auth/verify` displays the “Sign in” button without consuming the token. The token is consumed only when the button submits a POST request, so email scanners cannot prevent the user from signing in.
- **AC-1.30** Used or expired token → screen “Link is outdated” with the mail field (prefilled, if known) and the button “Get new”.
- **AC-1.31** Successful sign-in starts a 30-day session and redirects to `/` or the current onboarding step.
- **AC-1.32** "Exit" closes the current session; "Exit on all devices" - all user sessions.

### E. Application for beta

- **AC-1.33** Form on `/login`: post, profession, optional "how many customers per month" and Telegram, mandatory consent.
- **AC-1.34** After sending - "Thank you!" We'll write it when we open the place.” A repeated application with the same mail or mail of an already invited tester shows the same text and does not create a new record.
- **AC-1.35** `/admin/requests`: list of applications, new at the top. "Invite" creates an invitation (as AC-1.1), → `invited`'s request; "Reject" → `rejected`, without a letter.

### F. Notifications and Telegram in the settings

- **AC-1.36** `/settings/notifications`: Channel selection (Telegram/mail/off) and summary time in 30 minutes increments.
- **AC-1.37** If Telegram is not connected – the “Connect” button with QR (like AC-1.22); if connected – “@username · Disable”. The shutdown erases `telegram_chat_id` and transfers the channel to the mail.
- **AC-1.38** For a user whose `digest_channel` is not `telegram`, show “Get the daily digest in Telegram?” once, after the first day with a marked lesson. Dismissing it sets `telegram_prompt_dismissed_at`, and the banner stays hidden. Verify this after the lesson scenario is implemented.

## Technical requirements

Common to the entire product; in the following scenarios, we refer to them rather than repeat them.

- **Tokens**(invitation, input, Telegram): 32 random bytes, in the link - base64url, in the database - only SHA-256 hash. Disposable: the used or expired token does not work.
- **Protection against brute force and spam:**is not more than 1 login letter in 60 seconds to one mail and 10 requests per hour from one IP; the same for the application form.
- **Session:**httpOnly + Secure + SameSite=Lax cookie; extended with activity, no longer than 30 days from the last login.
- ****letters are sent out of the queue via the mailing service; the result is written in `email_log`. The sender is your domain with SPF, DKIM, DMARC configured: it depends on this whether the login link reaches.
- **Data** is stored on servers in Russia (152-FZ). Version the text of `/privacy` and `/terms` and record the accepted version.
- **Interface**in Russian, adaptive from 360 px. Form errors occur in the fields after pressing the button.
- **Time:**in the UTC database, shown in the user's time zone.
- **Admin**is assigned by the `is_admin` flag manually in the database (for both of you), there is no destination interface.

### Outside of scenario 1

- Passwords, entrance through social networks and public services.
- Change mail by the user - only through the database.
- Linking devices at the entrance (requested on the laptop – opened on the phone).
- Working hours are midnight.
- Sending the morning digest is part of the lesson scenario. This scenario saves the channel and time.

## Confirmed design refinements (2 December)

[Sign-in and onboarding artboards](https://claude.ai/artifact/8cXNPY9G4fL1Tr9EWLwJAe)

- **AC-1.39** On the first load while session and data resolve, show a lime splash with a thin graphite grid at the edges, the Уклад name and “Собираем ваше расписание…”. Use small translucent event cards in the corners for a lesson, payment, package and confirmation. Within the app use skeletons on loading transitions. The December draft used four animated bars in the loading tile. Use the approved B “Укладка” for the brand mark. Whether the four-bar motion stays as a distinct loading treatment remains open.
- **AC-1.40** Sign-in, email sent, invitation and expired invitation share the same split layout. The 600 px graphite left panel has branding, the product headline and audience, closed-beta caption, and three UI excerpts (today, monthly receipts and Telegram reminder actions) over a fading grid. The right white card contains the form.
- **AC-1.41** Put “Нет приглашения? Хочу в бету” in the upper right on the sign-in page. Put Terms, Privacy and Support links at the bottom. Center the 380–400 px desktop form.
- **AC-1.42** Center the email-sent and expired-invitation states. Use a 72 px icon on a lime or gray tile respectively, heading, body, full-width actions and a warm spam hint where relevant.
- **AC-1.43** The expired invitation states that the link was valid for 7 days, offers “Запросить новое приглашение” and links back to sign-in. Use the invited email when it is available.
- **AC-1.44** Center the brand and onboarding content. Put “Выйти” at top right. Show progress in the footer and omit the extra “Step N of 4” line.
- **AC-1.45** Keep a fixed rounded white footer with Back (empty on the first step), four connected 26 px step markers with 8 px corner radii, and the step actions. Use graphite checks for completed steps, lime numbering for the current step, and gray for future ones. Hours can be skipped. Digest offers Later and Done, with Done enabled after linking the bot when Telegram is selected. Keep the email option.
- **AC-1.46** Profession is a 2 × 2 selection of cards, with a pale-lime selection and graphite check. Continue with Next.
- **AC-1.47** Expand the first service preset with name, price, duration chips (30/45/60/90/custom) and format. Keep the remaining presets collapsed with edit and delete controls. Offer Add service.
- **AC-1.48** Each working-hours row shows an on/off switch, weekday and start/end fields, or “Выходной”. Show the browser-detected time zone and a Change action.
- **AC-1.49** Use a styled QR code with rounded dots, corner frames, product mark and high error correction. Show Open bot, waiting for Start, the digest preview, and an email fallback. Select the QR implementation separately.
- **AC-1.50** The setup checklist cannot be dismissed. Show “Настройка кабинета”, segmented progress and “N из 3”.
- **AC-1.51** Show the three steps: first student/client, schedule and Telegram invitation. Use consistent 200 px actions and 30 px status markers on desktop. Completed steps have checks, the current step is highlighted, and future steps use secondary actions. Replace the checklist with the regular Today section after all three are complete.
- **AC-1.52** Show the Today card beside the checklist with the week strip and empty lesson state. Offer the Telegram digest link when it is not connected.
- **AC-1.53** Show the same stat tiles as AC-5.29 with empty figures and real active-client count. Use 0 for received, debt and week lessons until data exists.

The demo uses a timed splash and local sign-in state. The live splash waits for session and data. The demo has an extra step label and uses a simulated bot action in place of a connectable QR. The specialist’s digest is optional during onboarding. The demo checklist remains at 0 of 3 until lessons are present and then disappears. The visible third action is a placeholder for the client invitation in AC-1.51. The manual invitation must be usable independently of P1 automatic reminders. Demo presets use example prices. MVP presets have blank prices and retain edited services on profession change (AC-1.17, AC-1.20).
