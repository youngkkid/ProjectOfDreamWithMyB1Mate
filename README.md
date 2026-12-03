# Уклад · standalone Telegram bot

This branch contains the standalone Telegram Bot API demo. Use Node.js 24 or newer, npm, and outbound access to Telegram. From the repository root:

```sh
npm ci
cp .env.example .env.local
```

Set `TELEGRAM_BOT_TOKEN` in `.env.local` with a test token from [@BotFather](https://t.me/BotFather). Git ignores this local file. If the variable is already set in the environment, it takes precedence. Run one polling instance per token:

```sh
npm run bot:dev
```

Open the printed Telegram link and use a private chat:

- `/start` introduces the bot.
- `/help` lists the commands.
- `/test` sends an example lesson reminder.

Account linking and scheduled delivery are pending. Run `npm run lint` and `npm run typecheck` from the root. See the [current MVP specification](https://github.com/youngkkid/ProjectOfDreamWithMyB1Mate/tree/develop/docs/specs) for the planned Telegram workflows.
