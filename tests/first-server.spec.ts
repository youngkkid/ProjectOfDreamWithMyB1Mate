import { randomUUID } from "node:crypto";
import { expect, test, type APIRequestContext } from "@playwright/test";
import { simpleParser } from "mailparser";
import { SMTPServer } from "smtp-server";
import { db } from "../server/db";
import { mailWorker } from "../server/mail";
import { hash, sessionCookie } from "../server/tokens";

const origin = process.env.UKLAD_APP_ORIGIN!;
const inbox = new Map<string, string[]>();
const rejectEmail = new Set<string>();
let smtp: SMTPServer;
let mail: ReturnType<typeof mailWorker>;
let ipNumber = 0;

const address = () => randomUUID() + "@example.test";
const requestIp = () => "192.0.2." + ++ipNumber;
const inviteForm = (email: string) => ({
  first: "Анна",
  last: "Тестова",
  email,
});
const validService = {
  name: "Первое занятие",
  minutes: 45,
  price: "0",
  group: false,
  capacity: 2,
};

function post(
  request: APIRequestContext,
  route: string,
  form: Record<string, string>,
  ip = requestIp(),
) {
  return request.post("/api/" + route, {
    form,
    maxRedirects: 0,
    headers: { Origin: origin, "x-uklad-test-ip": ip },
  });
}

function json(
  request: APIRequestContext,
  route: string,
  data: unknown,
  method = "POST",
) {
  return request.fetch("/api/" + route, {
    data,
    method,
    headers: { Origin: origin },
  });
}

async function flushMail() {
  while (await mail.sendNext()) {
    // Drain in test order.
  }
}

function latestLink(email: string, path: "/invite/" | "/auth/verify?token=") {
  const match = inbox
    .get(email)
    ?.at(-1)
    ?.split(path)
    .at(-1)
    ?.match(/^[A-Za-z0-9_-]{43}/)?.[0];
  expect(match, "the controlled inbox receives a link").toBeTruthy();
  return { path: path + match, token: match! };
}

function confirmation(token: string) {
  return {
    token,
    name: "Анна Тестова",
    consent: "yes",
    timezone: "Europe/Moscow",
    termsVersion: "test-1",
    privacyVersion: "test-1",
  };
}

async function operator(request: APIRequestContext) {
  const email = address();
  await db().query(
    `INSERT INTO users (email, name, timezone, terms_version, privacy_version, is_admin, onboarding_step)
     VALUES ($1, 'Тестовый оператор', 'UTC', 'test-1', 'test-1', true, 'done')`,
    [email],
  );
  expect((await post(request, "auth/request", { email })).status()).toBe(303);
  await flushMail();
  return post(request, "auth/verify", {
    token: latestLink(email, "/auth/verify?token=").token,
  });
}

async function sendInvite(request: APIRequestContext, email: string) {
  const result = await post(request, "operator/invitations", inviteForm(email));
  expect(result.headers().location).toContain("?message=");
  await flushMail();
  return latestLink(email, "/invite/");
}

test.beforeAll(async () => {
  smtp = new SMTPServer({
    disabledCommands: ["AUTH", "STARTTLS"],
    onData(stream, session, callback) {
      const chunks: Buffer[] = [];
      stream.on("data", (chunk: Buffer) => chunks.push(chunk));
      stream.once("end", async () => {
        const recipient = session.envelope.rcptTo[0].address;
        if (rejectEmail.has(recipient)) {
          callback(new Error("Controlled test rejection"));
          return;
        }
        try {
          const message = await simpleParser(Buffer.concat(chunks));
          inbox.set(recipient, [
            ...(inbox.get(recipient) ?? []),
            message.text ?? "",
          ]);
          callback();
        } catch {
          callback(new Error("Cannot read the test message"));
        }
      });
    },
  });
  await new Promise<void>((resolve) => smtp.listen(0, "127.0.0.1", resolve));
  const port = (smtp.server.address() as { port: number }).port;
  process.env.SMTP_URL = "smtp://127.0.0.1:" + port;
  process.env.SMTP_FROM = "Uklad <uklad@example.test>";
  mail = mailWorker();
});

test.afterAll(async () => {
  mail?.close();
  if (smtp) await new Promise<void>((resolve) => smtp.close(resolve));
  await db().end();
});

test("AC-1.1, AC-1.8: authorized operator, unauthorized requests, delivery log and failure", async ({
  browser,
  request,
}) => {
  const admin = await browser.newContext();
  const page = await admin.newPage();
  const email = address();
  expect(
    (await post(request, "operator/invitations", inviteForm(email))).status(),
  ).toBe(404);
  expect((await request.get("/operator/invitations")).status()).toBe(404);
  const none = await db().query("SELECT id FROM invitations WHERE email = $1", [
    email,
  ]);
  expect(none.rowCount).toBe(0);
  expect(inbox.has(email)).toBe(false);

  await operator(page.request);
  await page.goto("/operator/invitations");
  await page.getByLabel("Имя", { exact: true }).fill("Анна");
  await page.getByLabel("Фамилия").fill("Тестова");
  await page.getByLabel("Почта").fill(email);
  await page.getByRole("button", { name: "Отправить приглашение" }).click();
  await expect(page.getByRole("status")).toContainText("В очереди");
  await flushMail();
  await page.getByRole("link", { name: "Обновить статус" }).click();
  await expect(page.getByRole("status")).toContainText(
    "Принято почтовым транспортом",
  );
  latestLink(email, "/invite/");
  const row = (
    await db().query(
      `SELECT invitations.status, invitations.expires_at - invitations.sent_at = interval '7 days' AS deadline,
            email_log.provider_message_id
     FROM invitations JOIN email_log ON email_log.invitation_id = invitations.id WHERE email = $1`,
      [email],
    )
  ).rows[0];
  expect(row).toMatchObject({
    status: "sent",
    deadline: true,
    provider_message_id: expect.any(String),
  });

  const failure = address();
  rejectEmail.add(failure);
  const queued = await post(
    page.request,
    "operator/invitations",
    inviteForm(failure),
  );
  await flushMail();
  await page.goto(queued.headers().location);
  await expect(page.getByRole("status")).toContainText("Ошибка отправки");
  expect(inbox.has(failure)).toBe(false);
  await admin.close();
});

test("AC-1.9–AC-1.15: scanner GET, consent, invite expiry and simultaneous POST", async ({
  request,
  browser,
}) => {
  const admin = await browser.newContext();
  await operator(admin.request);
  const email = address();
  const invite = await sendInvite(admin.request, email);
  const expired = await sendInvite(admin.request, address());
  const revoked = await sendInvite(admin.request, address());
  await db().query(
    "UPDATE invitations SET expires_at = now() - interval '1 second' WHERE token_hash = $1",
    [hash(expired.token)],
  );
  await db().query(
    "UPDATE invitations SET status = 'revoked', revoked_at = now() WHERE token_hash = $1",
    [hash(revoked.token)],
  );

  for (let scan = 0; scan < 2; scan++) {
    const response = await request.get(invite.path);
    expect(response.status()).toBe(200);
    expect(response.headers()["set-cookie"]).toBeUndefined();
    expect(await response.text()).toContain("Вас пригласили в Уклад");
  }
  expect(
    (await request.get("/onboarding/profession", { maxRedirects: 0 })).status(),
  ).toBe(307);
  expect((await request.get("/api/services")).status()).toBe(401);
  expect(
    (await db().query("SELECT id FROM users WHERE email = $1", [email]))
      .rowCount,
  ).toBe(0);
  const opened = (
    await db().query(
      "SELECT status, opened_at FROM invitations WHERE email = $1",
      [email],
    )
  ).rows[0];
  expect(opened.status).toBe("opened");
  expect(opened.opened_at).toBeTruthy();

  const invalid = await post(request, "auth/accept", {
    ...confirmation(invite.token),
    name: "",
    consent: "",
  });
  expect(invalid.headers().location).toContain("?error=both");
  expect(invalid.headers()["set-cookie"]).toBeUndefined();
  for (const [link, message] of [
    [expired, "Приглашение устарело"],
    [revoked, "Приглашение недействительно"],
  ] as const) {
    expect(await (await request.get(link.path)).text()).toContain(message);
    expect(
      (await post(request, "auth/accept", confirmation(link.token))).headers()[
        "set-cookie"
      ],
    ).toBeUndefined();
  }
  expect(await (await request.get("/invite/unknown")).text()).toContain(
    "Приглашение недействительно",
  );

  const first = await browser.newContext();
  const second = await browser.newContext();
  const responses = await Promise.all([
    post(first.request, "auth/accept", confirmation(invite.token)),
    post(second.request, "auth/accept", confirmation(invite.token)),
  ]);
  expect(
    responses.filter((r) => r.headers()["set-cookie"]?.includes(sessionCookie)),
  ).toHaveLength(1);
  expect(
    responses.filter((r) =>
      r.headers().location.endsWith("/onboarding/profession"),
    ),
  ).toHaveLength(1);
  const result = (
    await db().query(
      `SELECT users.name, timezone, terms_version, privacy_version, terms_accepted_at, onboarding_step,
            count(sessions.token_hash)::int AS sessions FROM users LEFT JOIN sessions ON sessions.user_id = users.id
     WHERE email = $1 GROUP BY users.id`,
      [email],
    )
  ).rows[0];
  expect(result).toMatchObject({
    name: "Анна Тестова",
    timezone: "Europe/Moscow",
    terms_version: "test-1",
    privacy_version: "test-1",
    terms_accepted_at: expect.any(Date),
    onboarding_step: "profession",
    sessions: 1,
  });
  const used = await post(request, "auth/accept", confirmation(invite.token));
  expect(used.headers()["set-cookie"]).toBeUndefined();
  expect(await (await request.get(invite.path)).text()).toContain(
    "Вы уже зарегистрированы",
  );
  await Promise.all([admin.close(), first.close(), second.close()]);
});

test("AC-1.26–AC-1.31: generic response, cooldown, expiry, scan and single-use returning link", async ({
  browser,
  request,
}) => {
  const admin = await browser.newContext();
  await operator(admin.request);
  const email = address();
  const invite = await sendInvite(admin.request, email);
  const registration = await browser.newContext();
  await post(registration.request, "auth/accept", confirmation(invite.token));

  const known = await post(request, "auth/request", { email });
  const unknownAddress = address();
  const unknown = await post(request, "auth/request", {
    email: unknownAddress,
  });
  expect(unknown.status()).toBe(known.status());
  expect(unknown.headers().location).toBe(known.headers().location);
  const spoofed = await request.post("/api/auth/request", {
    form: { email },
    headers: { Origin: "https://other.example.test" },
  });
  expect(spoofed.status()).toBe(403);
  expect(await unknown.text()).toBe(await known.text());
  await flushMail();
  expect(inbox.has(unknownAddress)).toBe(false);
  const first = latestLink(email, "/auth/verify?token=");
  const count = inbox.get(email)!.length;
  const sentPage = await registration.newPage();
  await sentPage.clock.install();
  await sentPage.goto("/login");
  await sentPage.getByLabel("Почта").fill(email);
  await sentPage.getByRole("button", { name: "Получить ссылку" }).click();
  await expect(
    sentPage.getByRole("button", { name: "Отправить ещё раз" }),
  ).toBeDisabled();
  await sentPage.clock.fastForward(61_000);
  await expect(
    sentPage.getByRole("button", { name: "Отправить ещё раз" }),
  ).toBeEnabled();
  await sentPage.reload();
  await expect(
    sentPage.getByRole("button", { name: "Отправить ещё раз" }),
  ).toBeEnabled();
  await flushMail();
  expect(inbox.get(email)).toHaveLength(count);

  const liftCooldown = () =>
    db().query(
      "UPDATE login_rate_limits SET window_started_at = now() - interval '61 seconds' WHERE key = $1",
      [hash("email:" + email)],
    );
  await liftCooldown();
  await post(request, "auth/request", { email });
  await flushMail();
  expect(
    (await post(request, "auth/verify", { token: first.token })).headers()[
      "set-cookie"
    ],
  ).toBeUndefined();
  const second = latestLink(email, "/auth/verify?token=");
  const { rows } = await db().query(
    "SELECT expires_at - created_at = interval '15 minutes' AS deadline FROM login_tokens WHERE token_hash = $1",
    [hash(second.token)],
  );
  expect(rows[0].deadline).toBe(true);
  await db().query(
    "UPDATE login_tokens SET expires_at = now() - interval '1 second' WHERE token_hash = $1",
    [hash(second.token)],
  );
  expect(await (await request.get(second.path)).text()).toContain(
    "Ссылка устарела",
  );
  expect(
    (await post(request, "auth/verify", { token: second.token })).headers()[
      "set-cookie"
    ],
  ).toBeUndefined();

  await liftCooldown();
  await post(request, "auth/request", { email });
  await flushMail();
  const latest = latestLink(email, "/auth/verify?token=");
  for (let scan = 0; scan < 2; scan++) {
    const scanResponse = await request.get(latest.path);
    expect(await scanResponse.text()).toContain("Подтвердите вход");
    expect(scanResponse.headers()["set-cookie"]).toBeUndefined();
    expect((await request.get("/api/services")).status()).toBe(401);
  }
  const results = await Promise.all([
    post(request, "auth/verify", { token: latest.token }),
    post(request, "auth/verify", { token: latest.token }),
  ]);
  const winner = results.filter((r) =>
    r.headers()["set-cookie"]?.includes(sessionCookie),
  );
  expect(winner).toHaveLength(1);
  expect(winner[0].headers()["set-cookie"]).toMatch(
    /Max-Age=2592000;[^\n]*Secure;[^\n]*HttpOnly;[^\n]*SameSite=lax/i,
  );
  const used = await post(request, "auth/verify", { token: latest.token });
  expect(used.headers()["set-cookie"]).toBeUndefined();
  const sessionLifetime = (
    await db().query(
      "SELECT bool_and(sessions.expires_at - sessions.created_at = interval '30 days') AS valid FROM sessions JOIN users ON users.id = user_id WHERE email = $1",
      [email],
    )
  ).rows[0];
  expect(sessionLifetime.valid).toBe(true);
  await db().query(
    "UPDATE sessions SET expires_at = now() - interval '1 second' FROM users WHERE users.id = sessions.user_id AND email = $1",
    [email],
  );
  expect((await request.get("/api/services")).status()).toBe(401);
  expect(await (await request.get(latest.path)).text()).toContain(
    "Ссылка устарела",
  );
  await Promise.all([admin.close(), registration.close()]);
});

test("AC-1.16–AC-1.20, AC-1.24, AC-1.32: browser cabinet and owner isolation", async ({
  browser,
}) => {
  const admin = await browser.newContext();
  const mobile = await browser.newContext({
    viewport: { width: 360, height: 800 },
    timezoneId: "Europe/Moscow",
  });
  await operator(admin.request);
  const email = address();
  const invite = await sendInvite(admin.request, email);
  const page = await mobile.newPage();
  await page.goto(invite.path);
  await expect(page.getByLabel("Почта")).toHaveValue(email);
  await expect(page.getByLabel("Почта")).not.toBeEditable();
  await expect(page.getByLabel("Имя и фамилия")).toHaveValue("Анна Тестова");
  await page.getByLabel("Имя и фамилия").fill("Анна Специалист");
  const consent = page.getByRole("checkbox");
  await consent.focus();
  await page.keyboard.press("Space");
  await expect(consent).toBeChecked();
  const confirmationButton = page.getByRole("button", {
    name: "Войти",
    exact: true,
  });
  await confirmationButton.focus();
  await expect(confirmationButton).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/onboarding\/profession$/);
  await expect(page.getByRole("button", { name: "Далее" })).toBeDisabled();
  await page.getByRole("button", { name: "Другое" }).click();
  await expect(page.getByRole("button", { name: "Далее" })).toBeDisabled();
  expect(
    (
      await json(mobile.request, "onboarding/profession", {
        profession: "other",
        other: " ",
      })
    ).status(),
  ).toBe(422);
  await page.getByRole("button", { name: "Репетитор" }).click();
  await page.getByRole("button", { name: "Далее" }).click();
  await expect(page).toHaveURL(/\/onboarding\/services$/);
  await expect(page.getByLabel("Цена, ₽")).toHaveValue("");
  await expect(page.getByRole("button", { name: "Далее" })).toBeDisabled();
  await page.getByLabel("Название").fill(validService.name);
  await page.getByRole("button", { name: "Назад" }).click();
  await expect(page).toHaveURL(/\/onboarding\/profession$/);
  await page.getByRole("button", { name: "Тренер" }).click();
  await page.getByRole("button", { name: "Далее" }).click();
  await expect(page.getByLabel("Название")).toHaveValue(validService.name);
  await expect(page.getByText("Пробный урок")).toHaveCount(0);
  await expect(
    page.getByText("Групповая тренировка", { exact: true }),
  ).toBeVisible();

  for (const invalid of [
    { price: "" },
    { price: "-1" },
    { price: "12.5" },
    { name: " " },
    { name: "А".repeat(81) },
    { minutes: 4 },
    { minutes: 481 },
    { minutes: 5.5 },
    { group: true, capacity: 1 },
    { group: true, capacity: 51 },
  ]) {
    expect(
      (
        await json(mobile.request, "onboarding/services", [
          { ...validService, ...invalid },
        ])
      ).status(),
    ).toBe(422);
  }
  await page.getByRole("button", { name: "45 мин", exact: true }).click();
  await page.getByLabel("Цена, ₽").fill("0");
  await page.getByRole("button", { name: "Далее" }).click();
  await expect(page).toHaveURL(/\/onboarding\/hours$/);
  await expect(
    page.getByText("Первое занятие · 45 мин · Бесплатно"),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
  const before = (await (await mobile.request.get("/api/services")).json())
    .services[0];
  const savedProgress = (
    await db().query(
      "SELECT profession, onboarding_step, onboarding_completed_at FROM users WHERE email = $1",
      [email],
    )
  ).rows[0];
  expect(savedProgress).toEqual({
    profession: "trainer",
    onboarding_step: "hours",
    onboarding_completed_at: null,
  });

  const old = (await mobile.cookies()).find(
    ({ name }) => name === sessionCookie,
  )!;
  await page.getByRole("button", { name: "Выйти" }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(
    (
      await mobile.request.get("/api/services", {
        headers: { Cookie: old.name + "=" + old.value },
      })
    ).status(),
  ).toBe(401);

  const fresh = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const desktop = await fresh.newPage();
  await desktop.goto("/login");
  await desktop.getByLabel("Почта").fill(email);
  await desktop.getByRole("button", { name: "Получить ссылку" }).click();
  await expect(desktop).toHaveURL(/\/login\/sent$/);
  await flushMail();
  await desktop.goto(latestLink(email, "/auth/verify?token=").path);
  await desktop.getByRole("button", { name: "Войти", exact: true }).click();
  await expect(desktop).toHaveURL(/\/onboarding\/hours$/);
  await expect(
    desktop.getByText("Первое занятие · 45 мин · Бесплатно"),
  ).toBeVisible();
  expect(await desktop.evaluate(() => sessionStorage.length)).toBe(0);
  await desktop.getByRole("link", { name: "Изменить услуги" }).click();
  await expect(
    desktop.getByRole("button", { name: "Удалить услугу" }),
  ).toHaveCount(0);

  const outsider = await browser.newContext();
  const b = await sendInvite(admin.request, address());
  await post(outsider.request, "auth/accept", confirmation(b.token));
  expect(
    (
      await post(
        outsider.request,
        "operator/invitations",
        inviteForm(address()),
      )
    ).status(),
  ).toBe(404);
  const path = "services/" + before.id;
  const denied = await outsider.request.get("/api/" + path);
  expect(denied.status()).toBe(404);
  expect(await denied.json()).toEqual({ error: "not_found" });
  expect(
    (
      await json(
        outsider.request,
        path,
        { ...validService, name: "Чужая правка" },
        "PATCH",
      )
    ).status(),
  ).toBe(404);
  expect(await (await fresh.request.get("/api/" + path)).json()).toEqual(
    before,
  );

  const ownerUpdate = await json(
    fresh.request,
    path,
    { ...validService, price: "1250", group: true, capacity: 2 },
    "PATCH",
  );
  expect(ownerUpdate.status()).toBe(200);
  expect(
    (
      await db().query("SELECT price_kopecks FROM services WHERE id = $1", [
        before.id,
      ])
    ).rows[0].price_kopecks,
  ).toBe("125000");
  await Promise.all([
    admin.close(),
    mobile.close(),
    fresh.close(),
    outsider.close(),
  ]);
});

test("AC-1.21, AC-1.24: working hours, time zone and skip survive a fresh session", async ({
  browser,
  request,
}) => {
  const admin = await browser.newContext();
  const specialist = await browser.newContext({
    viewport: { width: 360, height: 800 },
  });
  await operator(admin.request);
  const email = address();
  const invite = await sendInvite(admin.request, email);
  await post(specialist.request, "auth/accept", confirmation(invite.token));

  expect(
    (
      await json(request, "onboarding/hours", { action: "skip", zone: "UTC" })
    ).status(),
  ).toBe(401);
  expect(
    (
      await json(specialist.request, "onboarding/hours", {
        action: "skip",
        zone: "UTC",
      })
    ).status(),
  ).toBe(409);
  expect(
    (
      await json(specialist.request, "onboarding/profession", {
        profession: "tutor",
      })
    ).ok(),
  ).toBe(true);
  expect(
    (
      await json(specialist.request, "onboarding/services", [validService])
    ).ok(),
  ).toBe(true);
  expect(
    (
      await json(specialist.request, "onboarding/hours", {
        action: "skip",
        zone: "Invalid/Zone",
      })
    ).status(),
  ).toBe(422);
  const badDay = { active: true, from: "18:00", to: "09:00" };
  expect(
    (
      await json(specialist.request, "onboarding/hours", {
        action: "save",
        zone: "Europe/Moscow",
        days: Array(7).fill(badDay),
      })
    ).status(),
  ).toBe(422);

  const page = await specialist.newPage();
  await page.goto("/onboarding/hours");
  await expect(
    page.getByRole("checkbox", { name: "Понедельник" }),
  ).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Пятница" })).toBeChecked();
  await expect(
    page.getByRole("checkbox", { name: "Суббота" }),
  ).not.toBeChecked();
  await expect(
    page.getByRole("checkbox", { name: "Воскресенье" }),
  ).not.toBeChecked();
  await expect(page.getByLabel("Понедельник с", { exact: true })).toHaveValue(
    "10:00",
  );
  await expect(page.getByLabel("Понедельник до", { exact: true })).toHaveValue(
    "20:00",
  );
  await expect(page.getByText("Часовой пояс · Москва")).toBeVisible();
  await page.getByLabel("Понедельник до", { exact: true }).fill("09:00");
  await expect(
    page.getByRole("button", { name: "Сохранить часы" }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Изменить часовой пояс" }).click();
  await page
    .getByLabel("Часовой пояс", { exact: true })
    .selectOption("Asia/Yekaterinburg");
  await page.getByRole("button", { name: "Пропустить" }).click();
  await expect(page).toHaveURL(/\/onboarding\/telegram$/);
  const query = () =>
    db().query(
      `SELECT timezone, onboarding_step, onboarding_completed_at, count(working_hours.weekday)::int AS days
     FROM users LEFT JOIN working_hours ON working_hours.user_id = users.id WHERE email = $1 GROUP BY users.id`,
      [email],
    );
  expect((await query()).rows[0]).toEqual({
    timezone: "Asia/Yekaterinburg",
    onboarding_step: "telegram",
    onboarding_completed_at: null,
    days: 0,
  });

  await page.getByRole("link", { name: "Изменить рабочие часы" }).click();
  await expect(page.getByLabel("Понедельник до", { exact: true })).toHaveValue(
    "20:00",
  );
  await page.getByLabel("Понедельник с", { exact: true }).fill("11:30");
  await page.getByLabel("Понедельник до", { exact: true }).fill("17:15");
  await page.getByRole("checkbox", { name: "Пятница" }).uncheck();
  await page.getByRole("button", { name: "Сохранить часы" }).click();
  await expect(page).toHaveURL(/\/onboarding\/telegram$/);
  expect((await query()).rows[0]).toMatchObject({ days: 7 });
  const prior = await db().query(
    "SELECT weekday, enabled, start_time, end_time FROM working_hours JOIN users ON user_id = users.id WHERE email = $1 ORDER BY weekday",
    [email],
  );
  expect(
    (
      await json(specialist.request, "onboarding/hours", {
        action: "skip",
        zone: "Asia/Yekaterinburg",
      })
    ).ok(),
  ).toBe(true);
  const afterSkip = await db().query(
    "SELECT weekday, enabled, start_time, end_time FROM working_hours JOIN users ON user_id = users.id WHERE email = $1 ORDER BY weekday",
    [email],
  );
  expect(afterSkip.rows).toEqual(prior.rows);
  await page.getByRole("button", { name: "Выйти" }).click();
  await expect(page).toHaveURL(/\/login$/);

  const fresh = await browser.newContext({ timezoneId: "Europe/Moscow" });
  await post(fresh.request, "auth/request", { email });
  await flushMail();
  const returning = await post(fresh.request, "auth/verify", {
    token: latestLink(email, "/auth/verify?token=").token,
  });
  expect(returning.headers().location).toBe(origin + "/onboarding/telegram");
  const desktop = await fresh.newPage();
  await desktop.goto(returning.headers().location);
  await expect(
    desktop.getByText("Первое занятие · 45 мин · Бесплатно"),
  ).toBeVisible();
  await desktop.getByRole("link", { name: "Изменить рабочие часы" }).click();
  await expect(
    desktop.getByLabel("Понедельник с", { exact: true }),
  ).toHaveValue("11:30");
  await expect(
    desktop.getByLabel("Понедельник до", { exact: true }),
  ).toHaveValue("17:15");
  await expect(
    desktop.getByRole("checkbox", { name: "Пятница" }),
  ).not.toBeChecked();
  await expect(desktop.getByText("Часовой пояс · Екатеринбург")).toBeVisible();
  await Promise.all([admin.close(), specialist.close(), fresh.close()]);
});

test("AC-2.2–AC-2.4, AC-2.6, AC-2.8–AC-2.12 and AC-2.37: client list, card and owner isolation", async ({
  browser,
  request,
}) => {
  const admin = await browser.newContext();
  const owner = await browser.newContext({
    viewport: { width: 360, height: 800 },
  });
  const outsider = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  await operator(admin.request);
  const ownerEmail = address();
  const invite = await sendInvite(admin.request, ownerEmail);
  const outsiderInvite = await sendInvite(admin.request, address());
  await post(owner.request, "auth/accept", confirmation(invite.token));
  await post(
    outsider.request,
    "auth/accept",
    confirmation(outsiderInvite.token),
  );

  expect((await request.get("/api/clients")).status()).toBe(401);
  const create = (ctx: APIRequestContext, data: unknown, key = randomUUID()) =>
    ctx.post("/api/clients", {
      data,
      headers: { Origin: origin, "Idempotency-Key": key },
    });
  expect((await create(request, { name: "Чужой" })).status()).toBe(401);
  const invalid = await create(owner.request, {
    name: " ",
    phone: "12",
    telegram: "@!error",
    about: "а".repeat(2001),
  });
  expect(invalid.status()).toBe(422);
  expect(await invalid.json()).toEqual({
    fields: ["name", "telegram", "phone", "about"],
  });
  expect((await create(owner.request, { name: "а".repeat(81) })).status()).toBe(
    422,
  );

  expect(
    (
      await json(owner.request, "onboarding/profession", {
        profession: "tutor",
      })
    ).ok(),
  ).toBe(true);
  expect(
    (await json(owner.request, "onboarding/services", [validService])).ok(),
  ).toBe(true);
  const page = await owner.newPage();
  await page.goto("/onboarding/hours");
  await page.getByRole("link", { name: "Ученики" }).click();
  await expect(page.getByText("Пока нет учеников.")).toBeVisible();
  const add = page.getByRole("button", { name: "Добавить ученика" });
  await add.focus();
  await page.keyboard.press("Enter");
  const modal = page.getByRole("dialog", { name: "Новый ученик" });
  await expect(modal.getByLabel("Имя")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(modal).toHaveCount(0);
  await expect(add).toBeFocused();
  await add.click();
  const nameInput = modal.getByLabel("Имя");
  await nameInput.fill("Черновик");
  page.once("dialog", (dialog) => dialog.dismiss());
  await page.keyboard.press("Escape");
  await expect(nameInput).toHaveValue("Черновик");

  await nameInput.fill("  Алёна Морозова  ");
  await modal.getByLabel("Telegram").fill("https://t.me/alena_test");
  await modal.getByLabel("Телефон").fill("8 900 123-45-67");
  await modal.getByLabel("Об ученике").fill("Цель\n<строка>");
  await modal.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(page).toHaveURL(/\/clients\/[0-9a-f-]+$/);
  const path = new URL(page.url()).pathname;
  await expect(
    page.getByRole("heading", { name: "Алёна Морозова" }),
  ).toBeVisible();
  await expect(page.getByText("Telegram · @alena_test")).toBeVisible();
  await expect(page.getByText("Телефон · +7 900 123-45-67")).toBeVisible();
  await expect(page.getByText("Цель <строка>")).toBeVisible();
  await expect(page.getByText(/Ученик добавлен/)).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(360);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Алёна Морозова" }),
  ).toBeVisible();

  const foreignPage = await outsider.newPage();
  expect((await foreignPage.goto(path))?.status()).toBe(404);
  expect((await outsider.request.get("/api" + path)).status()).toBe(404);
  expect(
    (
      await json(outsider.request, path.slice(1), { name: "Подмена" }, "PATCH")
    ).status(),
  ).toBe(404);
  expect(await (await outsider.request.get("/api/clients")).json()).toEqual({
    clients: [],
  });
  const original = await (await owner.request.get("/api" + path)).json();
  expect(original).toMatchObject({
    name: "Алёна Морозова",
    telegram: "alena_test",
    phone: "+79001234567",
    about: "Цель\n<строка>",
  });
  expect(original).not.toHaveProperty("user_id");

  await page.getByRole("button", { name: "Редактировать" }).click();
  const edit = page.getByRole("dialog", { name: "Редактировать карточку" });
  await expect(edit.getByLabel("Telegram")).toHaveValue("alena_test");
  await edit.getByLabel("Имя").fill("Алёна М.");
  await edit.getByLabel("Телефон").fill("+44 20 7946 0958");
  await edit.getByRole("button", { name: "Сохранить", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Алёна М." })).toBeVisible();
  await expect(page.getByText("Телефон · +442079460958")).toBeVisible();

  await page.getByRole("link", { name: "Ученики" }).click();
  await expect(page.getByRole("link", { name: /Алёна М./ })).toBeVisible();
  await add.click();
  await modal.getByLabel("Имя").fill("Второй ученик");
  await modal.getByRole("button", { name: "Сохранить и добавить ещё" }).click();
  await expect(modal.getByLabel("Имя")).toHaveValue("");
  await expect(modal.getByLabel("Имя")).toBeFocused();
  await modal.getByRole("link", { name: "Открыть" }).click();
  await expect(
    page.getByRole("heading", { name: "Второй ученик" }),
  ).toBeVisible();

  const key = randomUUID();
  const [first, repeated] = await Promise.all([
    create(
      owner.request,
      {
        name: "Имя  с пробелами",
        phone: "9001234567",
        telegram: "@repeat_test",
      },
      key,
    ),
    create(
      owner.request,
      {
        name: "Имя  с пробелами",
        phone: "9001234567",
        telegram: "@repeat_test",
      },
      key,
    ),
  ]);
  expect([first.status(), repeated.status()].sort()).toEqual([200, 201]);
  const same = await first.json();
  expect(await repeated.json()).toEqual(same);
  expect(same).toMatchObject({
    telegram: "repeat_test",
    phone: "+79001234567",
  });
  const events = await db().query(
    "SELECT type FROM client_events WHERE client_id = $1",
    [same.id],
  );
  expect(events.rows).toEqual([{ type: "created" }]);
  expect(
    (
      await db().query("SELECT name_normalized FROM clients WHERE id = $1", [
        same.id,
      ])
    ).rows[0].name_normalized,
  ).toBe("имя с пробелами");

  const ownAtSecondOwner = await create(
    outsider.request,
    { name: "Другой владелец" },
    key,
  );
  expect(ownAtSecondOwner.status()).toBe(201);
  expect((await ownAtSecondOwner.json()).id).not.toBe(same.id);
  await Promise.all([admin.close(), owner.close(), outsider.close()]);
});
