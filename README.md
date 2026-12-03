# Уклад · web prototype

This branch contains the standalone Next.js, TypeScript, and Tailwind CSS demo of «Уклад». Use Node.js 24 and npm. From the repository root:

```sh
npm ci
npm run dev
```

Open [the local demo](http://127.0.0.1:3000). Enter an example email, choose «Открыть ссылку для входа · демо», and click «Войти». After onboarding, select «Добавить демоданные». Try Home → «Закрыть день», Calendar → lesson, and Clients → client card → payment or package.

The demo stores fictional records in the browser and simulates sign-in and Telegram. Payments are available from the client card. The standalone Payments destination is disabled. Real email, Telegram delivery, server persistence, and payment processing belong to MVP development.

Run `npm run lint`, `npm run typecheck`, and `npm run build` from the root. See the [prototype verification](docs/prototype-verification.md) and [current MVP specification](https://github.com/youngkkid/ProjectOfDreamWithMyB1Mate/tree/develop/docs/specs).
