import { setTimeout as delay } from "node:timers/promises";

type Update = {
  update_id: number;
  message?: {
    chat: { id: number; type: string };
    text?: string;
  };
};

type TelegramResponse<Result> =
  | { ok: true; result: Result }
  | { ok: false; error_code: number; parameters?: { retry_after?: number } };

class TelegramError extends Error {
  readonly code: number;
  readonly retryAfter?: number;

  constructor(code: number, retryAfter?: number) {
    super();
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

const replies = new Map([
  [
    "/start",
    "Привет! Я Уклад, бот для напоминаний о занятиях.\n\nСейчас я работаю в тестовом режиме. Отправьте /test, чтобы увидеть пример напоминания.",
  ],
  ["/help", "/start — о боте\n/help — список команд\n/test — пример напоминания"],
  ["/test", "Тестовое напоминание: занятие завтра в 15:00"],
]);

const pollTimeoutSeconds = 25;

async function telegram<Result>(
  token: string,
  method: "getMe" | "getUpdates" | "sendMessage",
  payload: Record<string, unknown> = {},
): Promise<Result> {
  const timeoutSeconds = method === "getUpdates" ? pollTimeoutSeconds + 10 : 10;
  const response = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload),
    redirect: "error",
    signal: AbortSignal.timeout(timeoutSeconds * 1_000),
  });
  const body: TelegramResponse<Result> | undefined = await response.json().catch(() => undefined);

  if (body?.ok === false) {
    throw new TelegramError(body.error_code, body.parameters?.retry_after);
  }
  if (!response.ok) {
    throw new TelegramError(response.status);
  }
  if (body?.ok !== true) {
    throw new Error("Invalid Telegram API response");
  }
  return body.result;
}

function describeError(error: unknown): string {
  // Network errors and Telegram response descriptions can contain the request URL.
  if (!(error instanceof TelegramError) || !Number.isInteger(error.code)) {
    return "Не удалось получить ответ от Telegram Bot API.";
  }
  if (error.code === 401 || error.code === 404) {
    return "Telegram отклонил токен. Проверьте TELEGRAM_BOT_TOKEN.";
  }
  if (error.code === 409) {
    return "Telegram вернул конфликт (409). Проверьте, что запущен один экземпляр бота и для токена не настроен вебхук.";
  }
  return `Telegram Bot API вернул ошибку ${error.code}.`;
}

function getReply(text: string | undefined, username: string): string | undefined {
  const command = text?.split(/\s+/, 1)[0].toLowerCase();
  if (!command) return undefined;

  const suffix = `@${username.toLowerCase()}`;
  const name = command.endsWith(suffix) ? command.slice(0, -suffix.length) : command;
  return replies.get(name);
}

async function run(token: string): Promise<void> {
  const bot = await telegram<{ username: string }>(token, "getMe");
  if (!/^[A-Za-z0-9_]+$/.test(bot.username ?? "")) {
    throw new Error("Invalid Telegram bot username");
  }
  console.log(`Бот подключён. Откройте https://t.me/${bot.username} и отправьте /start.`);

  let offset: number | undefined;
  while (true) {
    let updates: Update[];
    try {
      updates = await telegram<Update[]>(token, "getUpdates", {
        offset,
        timeout: pollTimeoutSeconds,
        allowed_updates: ["message"],
      });
    } catch (error) {
      if (error instanceof TelegramError && [401, 403, 404, 409].includes(error.code)) {
        throw error;
      }
      console.error(`Не удалось получить сообщения. ${describeError(error)}`);
      const retryAfter = error instanceof TelegramError ? error.retryAfter : undefined;
      await delay(Math.max(2, retryAfter ?? 0) * 1_000);
      continue;
    }

    for (const { update_id, message } of updates) {
      if (message?.chat.type === "private") {
        const reply = getReply(message.text, bot.username);
        if (reply !== undefined) {
          try {
            await telegram(token, "sendMessage", { chat_id: message.chat.id, text: reply });
          } catch (error) {
            console.error(`Не удалось отправить ответ. ${describeError(error)}`);
          }
        }
      }
      offset = update_id + 1;
    }
  }
}

const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
if (!token) {
  console.error("Укажите TELEGRAM_BOT_TOKEN в .env.local или в окружении.");
  process.exitCode = 1;
} else if (!/^\d+:[A-Za-z0-9_-]+$/.test(token)) {
  console.error("Проверьте формат TELEGRAM_BOT_TOKEN. Используйте токен от @BotFather.");
  process.exitCode = 1;
} else {
  try {
    await run(token);
  } catch (error) {
    console.error(describeError(error));
    process.exitCode = 1;
  }
}
