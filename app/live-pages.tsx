import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { accountFor, inspectInvitation, inspectLogin } from "../server/auth";
import { consent } from "../server/config";
import { db } from "../server/db";
import { loginNoticeCookie, sessionCookie } from "../server/tokens";
import { email, stepPath, uuid } from "../server/validation";
import { listServices, serviceEditor } from "../server/workspace";
import { AuthPreview } from "./auth-preview";
import {
  InviteForm,
  LiveCabinet,
  LiveOnboarding,
  ResendForm,
} from "./live-forms";
import { LiveClients } from "./live-clients";
import { LiveWorkingHours } from "./live-working-hours";
import { workingHours } from "../server/working-hours";
import { steps } from "./routes";

type Search = Record<string, string | string[] | undefined>;
const field = (value: string | string[] | undefined) =>
  typeof value === "string" ? value : "";

export async function currentAccount() {
  return accountFor((await cookies()).get(sessionCookie)?.value ?? "");
}

function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="auth-layout">
      <AuthPreview />
      <main className="auth-main">
        <div className="auth-form">{children}</div>
      </main>
    </div>
  );
}

function LoginForm({
  address,
  invalid = false,
}: {
  address: string;
  invalid?: boolean;
}) {
  return (
    <form action="/api/auth/request" method="post">
      <label>
        Почта
        <input
          type="email"
          name="email"
          autoComplete="email"
          defaultValue={address}
          required
          maxLength={254}
          aria-invalid={invalid}
          aria-describedby={invalid ? "email-error" : undefined}
        />
      </label>
      {invalid && (
        <small id="email-error" role="alert">
          Укажите адрес электронной почты.
        </small>
      )}
      <button className="primary">Получить ссылку</button>
    </form>
  );
}

async function InvitePage({ token, error }: { token: string; error?: string }) {
  const invite = await inspectInvitation(token);
  if (!invite || invite.status === "revoked")
    return (
      <AuthFrame>
        <h1>Приглашение недействительно</h1>
        <p>Свяжитесь с оператором, который отправил вам приглашение.</p>
        <Link href="/login">На страницу входа</Link>
      </AuthFrame>
    );
  const login = "/login?email=" + encodeURIComponent(invite.email);
  if (invite.status === "accepted")
    return (
      <AuthFrame>
        <h1>Вы уже зарегистрированы</h1>
        <Link className="primary" href={login}>
          Войти
        </Link>
      </AuthFrame>
    );
  if (invite.expired)
    return (
      <AuthFrame>
        <h1>Приглашение устарело</h1>
        <p>
          Ссылка действовала 7 дней. Свяжитесь с оператором, чтобы получить
          новое приглашение.
        </p>
        <Link href={login}>На страницу входа</Link>
      </AuthFrame>
    );
  return (
    <AuthFrame>
      <h1>Вас пригласили в Уклад</h1>
      <InviteForm
        token={token}
        address={invite.email}
        name={invite.first_name + " " + invite.last_name}
        agreement={consent()}
        error={error}
      />
    </AuthFrame>
  );
}

async function VerifyPage({ token }: { token: string }) {
  const verification = await inspectLogin(token);
  return (
    <AuthFrame>
      {verification?.valid ? (
        <>
          <h1>Подтвердите вход</h1>
          <form action="/api/auth/verify" method="post">
            <input type="hidden" name="token" value={token} />
            <button className="primary">Войти</button>
          </form>
        </>
      ) : (
        <>
          <h1>Ссылка устарела</h1>
          <p>Запросите новую ссылку для входа.</p>
          <LoginForm address={verification?.email ?? ""} />
        </>
      )}
    </AuthFrame>
  );
}

const labels = {
  queued: "В очереди",
  sent: "Принято почтовым транспортом",
  failed: "Ошибка отправки",
};

async function OperatorPage({ search }: { search: Search }) {
  if (!(await currentAccount())?.is_admin) notFound();
  const id = field(search.message);
  const error = field(search.error);
  const status = uuid(id)
    ? (
        await db().query<{
          status: keyof typeof labels;
          to_email: string;
          provider_message_id: string | null;
        }>(
          "SELECT status, to_email, provider_message_id FROM email_log WHERE id = $1 AND kind = 'invite'",
          [id],
        )
      ).rows[0]
    : null;
  return (
    <LiveCabinet>
      <main className="on-content">
        <h1>Пригласить специалиста</h1>
        <form
          className="box form-grid"
          method="post"
          action="/api/operator/invitations"
        >
          <label>
            Имя
            <input name="first" required maxLength={75} />
          </label>
          <label>
            Фамилия
            <input name="last" required maxLength={75} />
          </label>
          <label>
            Почта
            <input type="email" name="email" required maxLength={254} />
          </label>
          <div className="chips">
            <button className="primary">Отправить приглашение</button>
            <button className="secondary" name="resend" value="yes">
              Отправить повторно
            </button>
          </div>
        </form>
        {error === "fields" && (
          <p role="alert">Проверьте имя, фамилию и почту.</p>
        )}
        {error === "existing" && (
          <p role="alert">
            Адрес уже зарегистрирован или для него есть приглашение. Повторно
            можно отправить действующее или истёкшее приглашение после обработки
            предыдущего письма.
          </p>
        )}
        {status && (
          <section className="box stack" aria-label="Результат отправки">
            <p role="status">
              {labels[status.status]} · {status.to_email}
            </p>
            {status.provider_message_id && (
              <small>{status.provider_message_id}</small>
            )}
            <a href={"/operator/invitations?message=" + id}>Обновить статус</a>
          </section>
        )}
      </main>
    </LiveCabinet>
  );
}

export async function LivePage({
  screen,
  search,
}: {
  screen: string[];
  search: Search;
}) {
  const path = "/" + screen.join("/");
  const address = email(field(search.email)) ?? "";
  if (path === "/login")
    return (
      <AuthFrame>
        <h1>Вход</h1>
        <p>Пришлём ссылку на почту.</p>
        <LoginForm address={address} invalid={search.error === "email"} />
      </AuthFrame>
    );
  if (path === "/login/sent") {
    const value = (await cookies()).get(loginNoticeCookie)?.value;
    let notice: { address: string; resendAt: number } | null = null;
    if (value) {
      try {
        const data = JSON.parse(value);
        const address = email(data?.address);
        if (
          address &&
          typeof data.resendAt === "number" &&
          Number.isFinite(data.resendAt)
        ) {
          notice = { address, resendAt: data.resendAt };
        }
      } catch {
        // A missing or unreadable notice only removes the resend shortcut.
      }
    }
    return (
      <AuthFrame>
        <h1>Проверьте почту</h1>
        <p>
          Если для этого адреса доступен вход, письмо со ссылкой придёт на
          почту.
        </p>
        {notice && (
          <>
            <p>{notice.address}</p>
            <ResendForm address={notice.address} resendAt={notice.resendAt} />
          </>
        )}
        <p>Если письма нет, загляните в папку «Спам».</p>
        <Link href="/login">Изменить почту</Link>
      </AuthFrame>
    );
  }
  if (screen.length === 2 && screen[0] === "invite") {
    return <InvitePage token={screen[1]} error={field(search.error)} />;
  }
  if (path === "/auth/verify")
    return <VerifyPage token={field(search.token)} />;
  if (path === "/operator/invitations") return <OperatorPage search={search} />;
  if (path === "/terms" || path === "/privacy") {
    const agreement = consent();
    if (!agreement.test)
      redirect(path === "/terms" ? agreement.termsUrl : agreement.privacyUrl);
    return (
      <AuthFrame>
        <h1>{path === "/terms" ? "Условия" : "Политика конфиденциальности"}</h1>
        <p>
          Тестовая версия test-1 для проверки сценария с вымышленными данными.
        </p>
      </AuthFrame>
    );
  }

  if (
    !["/home", "/calendar", "/clients", ...steps].includes(path) &&
    !(screen.length === 2 && screen[0] === "clients")
  )
    notFound();
  const account = await currentAccount();
  if (!account) redirect("/login");
  if (screen[0] === "clients")
    return <LiveClients account={account} id={screen[1]} />;
  const resume = stepPath(account.onboarding_step);
  if (path === "/onboarding/profession") {
    return (
      <LiveOnboarding
        key={path}
        step="profession"
        profession={account.profession}
        other={account.profession_other ?? ""}
        services={[]}
      />
    );
  }
  if (path === "/onboarding/services") {
    if (!account.profession) redirect("/onboarding/profession");
    return (
      <LiveOnboarding
        key={path}
        step="services"
        profession={account.profession}
        other={account.profession_other ?? ""}
        services={await serviceEditor(account)}
      />
    );
  }
  if (["/onboarding/hours", "/onboarding/telegram", "/home"].includes(path)) {
    const editingHours =
      path === "/onboarding/hours" && account.onboarding_step === "telegram";
    if (path !== resume && !editingHours) redirect(resume);
    const services = await listServices(account.id);
    return (
      <LiveCabinet>
        <main className="on-content">
          <h1>Ваш кабинет</h1>
          <Link href="/clients">
            {account.profession === "tutor" ? "Ученики" : "Клиенты"}
          </Link>
          <section className="box stack">
            <h2>Сохранённые услуги</h2>
            <ul>
              {services.map((service) => (
                <li key={service.id}>
                  {service.name} · {service.minutes} мин ·{" "}
                  {service.price === "0" ? "Бесплатно" : service.price + " ₽"}
                </li>
              ))}
            </ul>
            <Link href="/onboarding/services">Изменить услуги</Link>
          </section>
          {path === "/onboarding/hours" && (
            <LiveWorkingHours
              initialZone={account.timezone}
              initialDays={await workingHours(account.id)}
              editing={editingHours}
            />
          )}
          {path === "/onboarding/telegram" && (
            <section className="box stack">
              <h2>Сводка дня</h2>
              <p>Следующий шаг настройки кабинета.</p>
              <Link href="/onboarding/hours">Изменить рабочие часы</Link>
            </section>
          )}
        </main>
      </LiveCabinet>
    );
  }
  redirect(resume);
}
