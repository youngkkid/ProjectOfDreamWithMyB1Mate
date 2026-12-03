import nodemailer from "nodemailer";
import { appOrigin } from "./config.ts";
import { transaction } from "./db.ts";
import { emailToken, hash } from "./tokens.ts";

type Message = {
  id: string;
  to_email: string;
  kind: "invite" | "login";
  first_name: string | null;
  token_hash: string | null;
};

export function mailWorker() {
  const smtp = process.env.SMTP_URL;
  const from = process.env.SMTP_FROM;
  if (!smtp || !from) throw new Error("SMTP_URL and SMTP_FROM are required");
  emailToken("login", "worker-config-check");
  const origin = appOrigin();
  const options = new URL(smtp);
  if (!["smtp:", "smtps:"].includes(options.protocol))
    throw new Error("Expected an SMTP URL");
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(options.hostname);
  const transport = nodemailer.createTransport({
    host: options.hostname,
    port: Number(options.port || (options.protocol === "smtps:" ? 465 : 587)),
    secure: options.protocol === "smtps:",
    requireTLS: !local && options.protocol === "smtp:",
    auth: options.username
      ? {
          user: decodeURIComponent(options.username),
          pass: decodeURIComponent(options.password),
        }
      : undefined,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 10000,
  });

  async function sendNext() {
    return transaction(async (client) => {
      const { rows } = await client.query<Message>(
        `SELECT email_log.id, to_email, kind, first_name,
           CASE WHEN invitations.status IN ('sent', 'opened') AND invitations.expires_at > clock_timestamp()
                  THEN invitations.token_hash
                WHEN login_tokens.used_at IS NULL AND login_tokens.revoked_at IS NULL
                     AND login_tokens.expires_at > clock_timestamp() THEN login_tokens.token_hash
           END AS token_hash
         FROM email_log
         LEFT JOIN invitations ON invitations.id = email_log.invitation_id
         LEFT JOIN login_tokens ON login_tokens.id = email_log.login_token_id
         WHERE email_log.status = 'queued'
         ORDER BY email_log.created_at, email_log.id
         LIMIT 1 FOR UPDATE OF email_log SKIP LOCKED`,
      );
      const message = rows[0];
      if (!message) return false;

      const token = emailToken(message.kind, message.id);
      let providerId: string | null = null;
      if (message.token_hash === hash(token)) {
        const invite = message.kind === "invite";
        const link =
          origin + (invite ? "/invite/" : "/auth/verify?token=") + token;
        try {
          const result = await transport.sendMail({
            from,
            to: message.to_email,
            messageId: "<" + message.id + "@" + new URL(origin).hostname + ">",
            subject: invite
              ? "Приглашение в Уклад"
              : "Ссылка для входа в Уклад",
            text: invite
              ? `${message.first_name}, вас пригласили в Уклад. Подтвердите вход в течение 7 дней:\n${link}`
              : `Откройте ссылку и подтвердите вход в Уклад в течение 15 минут:\n${link}`,
          });
          if (result.accepted.length) providerId = result.messageId;
        } catch {
          // Transport diagnostics may contain credentials or message contents.
        }
      }
      await client.query(
        "UPDATE email_log SET status = $1, provider_message_id = $2, finished_at = now() WHERE id = $3",
        [providerId ? "sent" : "failed", providerId, message.id],
      );
      return true;
    });
  }

  return { sendNext, close: () => transport.close() };
}
