# Design decisions v2

Confirmed by Nikita Tolpekin (design) on 4–7 December 2026. D1.7 and D6.5 were added and D6.3 revised on 23 December 2026. Reference: the published artboards and `design/boards/`, change log in [`design/CHANGELOG.md`](../../design/CHANGELOG.md).

**Precedence.** These decisions supersede any conflicting text and acceptance criteria in scenarios 1–6. Each row names the criteria it replaces. Where a board and a scenario disagree and this file says nothing, ask before implementing — do not pick the scenario text by default.

## D1. Navigation and panels

| # | Decision | Replaces | Boards |
| --- | --- | --- | --- |
| D1.1 | **Adding or editing never leaves the current screen.** “New client”, “New lesson”, “Reschedule”, “Cancel”, “Record payment” and “Sell package” open as a panel over the screen the person is on — Home, Calendar, Clients, client record or Payments. After save the person stays where they were and sees the result there (e.g. the Home checklist turns to “1 of 3”). Only “Open list” / “Open calendar” links navigate. | AC-2.1, AC-2.8 (“takes the specialist to the Schedule scenario”), AC-3.1 entry points, AC-5.x home buttons | `MainEmpty0`, `ClientNew`, `LessonNew` |
| D1.2 | **Panels are non-modal** on desktop: 400–420 px on the right, no dim, the page stays usable. On phones (≤ 600 px) every panel is a bottom sheet with a handle and dim. The only centred dimmed modal is **Close day**. | “One modal” in scenario 2, modal list in scenario 3 routes, AC-3.31 “dialog” | `ClientNew`, `LessonMove`, `M_ClientNew`, `M_LessonMove` |
| D1.3 | **Nested add.** “+ New client” inside the New lesson panel opens the client form; after save it returns to the lesson with that client selected. Nothing typed in the lesson is lost. | — | `LessonNew` |
| D1.4 | **Client record → “Lesson”** opens New lesson in place with the client preselected (not the calendar page). | AC-3.1 | `Client`, `M_Client` |
| D1.5 | **Phone, fifth tab is “Профиль”** with the user’s initials: My data and sign-in, Notifications, Services, Client messages, Support; “Выйти из аккаунта” at the bottom. | design README “Ещё” | `M_More` |
| D1.6 | **One primary (mint) button per screen.** One add entry point per list: either the header button or an “Add …” row at the end of the list, not both (Services uses the row). | — | `Services`, `M_Services` |
| D1.7 | **“Закрыть день” on Home follows AC-5.15.** The v2 boards show the button while lessons are still ahead; the designer will correct them. | Button visibility on the v2 boards | `Main`, `M_Main` |

## D2. Clients

| # | Decision | Replaces | Boards |
| --- | --- | --- | --- |
| D2.1 | A **contact person’s phone that matches another client** is a yellow warning under a normal field: “Этот номер уже есть у Пети Соколова (мама). Если это одна семья — всё в порядке.” Never a red field — it is not an error and does not block saving. A match on the **client’s own** Telegram/phone keeps the explicit confirm from AC-2.13. | AC-2.14 wording | `ClientNew`, `M_ClientNew` |
| D2.2 | Client record contacts show Telegram status per contact. “Telegram не подключён” comes with an inline **“Пригласить в Telegram”** button that opens the invite panel (link, text, copy/send). | — | `Client`, `ClientTgInvite`, `M_TgInvite` |
| D2.3 | Clients list subtitle: “28 активных · 1 на паузе · 3 в архиве”. | — | `Clients` |

## D3. Schedule

| # | Decision | Replaces | Boards |
| --- | --- | --- | --- |
| D3.1 | **Reschedule panel order:** new date / time / duration fields first; directly under them “Время свободно — пересечений нет” or the overlap warning; then the **“Сейчас → Станет”** cards. The old time is not struck through. Series: “Только это занятие / Это и следующие”. Then “Сообщить ученику” switch and the note that confirmation will reset. | AC-3.31 layout | `LessonMove`, `M_LessonMove` |
| D3.2 | Calendar “Show cancelled” is a switch, not a checkbox. On phones the grid starts right under the day strip; the unmarked-lessons notice and the legend do not push it down. | — | `Calendar`, `M_Calendar` |

## D4. Payments

| # | Decision | Replaces | Boards |
| --- | --- | --- | --- |
| D4.1 | **All three tabs ship in P0**, in this order: **Все оплаты · Должники · Итоги**. `/payments` redirects to **`/payments/list`**. Home links still open Debtors / Summary directly. | Open decision “Which Payments tabs ship”, route table (`/payments` → debtors), tab order in “Section Payments” | `PaymentsAll`, `Payments`, `PaymentsSummary` |
| D4.2 | **Debtors** header: two tiles — “Всего должны” (graphite) and “Без чека: N оплат · сумма”. Row caption “Последний урок — чт, 17 дек”. | AC-4.34 layout | `Payments`, `M_Debtors` |
| D4.3 | **Summary is a dashboard**: month switcher with comparison to the previous month only; four tiles (received with % badge, accrued, debt today with change, packages sold); weekly receipts chart (current month `#0a7a5d`, previous `#4fc39f`, current week hatched); payment methods with bars; top debtors; receipts and packages as separate blocks. Receipts progress is one continuous bar, never one segment per payment. | AC-4.36 “No schedules” / three figures | `PaymentsSummary`, `M_Summary` |

## D5. First sign-in

| # | Decision | Replaces | Boards |
| --- | --- | --- | --- |
| D5.1 | **Splash** shows at least 2 s; the logo bars animate in a loop (1.2 s cycle), hint chips float. White chips with dark text. | “timed splash” duration | `Splash`, `M_Splash` |
| D5.2 | **Phone sign-in**: dark header with the slogan, white sheet with 16 px top radius overlapping it, form right under the header, “Хочу в бету” under the button. | — | `M_Login`, `M_Sent`, `M_Invite` |
| D5.3 | Beta request and thanks screens as drawn; top-right link “Нет приглашения? Хочу в бету”. | — | `BetaRequest`, `BetaThanks` |

## D6. Visual system

| # | Decision |
| --- | --- |
| D6.1 | Keyboard focus = hover background + `--focus-ring`, no outline (except forced-colors). |
| D6.2 | Page title → subtitle gap: 10 px desktop, 6 px phone. |
| D6.3 | Do not add new colours, sizes, radii or shadows in `app/*.css`. Use `design/tokens.css` and the `mc-*` classes from `design/bundle.css`. Screen layout dimensions come from the board. `design/**` is read-only in UI tasks: if a value is missing, stop and ask the designer, who adds it in a separate pull request. |
| D6.4 | States (hover, pressed, disabled, empty, skeleton, error, toast) follow `design/boards/States.png`. |
| D6.5 | The product font is Manrope. The v2 boards were exported with another font. Until they are re-exported, text width and wrapping differences caused by the font are not defects, and sizes are not adjusted for them. |
