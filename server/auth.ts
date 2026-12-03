import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { db, transaction } from "./db.ts";
import { emailToken, hash, sessionToken, validToken } from "./tokens.ts";
import type { Profession, ServiceInput, Step } from "./validation.ts";

export type Account = {
  id: string;
  email: string;
  name: string;
  timezone: string;
  is_admin: boolean;
  profession: Profession | null;
  profession_other: string | null;
  onboarding_step: Step;
  service_drafts: { profession: Profession; services: ServiceInput[] } | null;
};

export async function accountFor(token: string) {
  if (!validToken(token)) return null;
  const { rows } = await db().query<Account>(
    `SELECT users.* FROM sessions
     JOIN users ON users.id = sessions.user_id
     WHERE sessions.token_hash = $1 AND sessions.expires_at > clock_timestamp()`,
    [hash(token)],
  );
  if (!rows[0]) return null;
  await db().query(
    `UPDATE sessions SET last_seen_at = now()
     WHERE token_hash = $1 AND last_seen_at < now() - interval '1 minute'`,
    [hash(token)],
  );
  return rows[0];
}

async function newSession(client: PoolClient, userId: string) {
  const token = sessionToken();
  await client.query(
    "INSERT INTO sessions (token_hash, user_id) VALUES ($1, $2)",
    [hash(token), userId],
  );
  return token;
}

export async function logout(token: string) {
  if (validToken(token))
    await db().query("DELETE FROM sessions WHERE token_hash = $1", [
      hash(token),
    ]);
}

export async function issueInvitation(
  operatorId: string,
  input: {
    email: string;
    first: string;
    last: string;
    resend: boolean;
  },
) {
  const message = randomUUID();
  const tokenHash = hash(emailToken("invite", message));
  return transaction(async (client) => {
    const operator = await client.query(
      "SELECT id FROM users WHERE id = $1 AND is_admin FOR NO KEY UPDATE",
      [operatorId],
    );
    if (!operator.rowCount) return { status: "forbidden" } as const;

    const { rows } = await client.query<{ id: string }>(
      `INSERT INTO invitations (id, email, first_name, last_name, token_hash, expires_at)
       SELECT $1, $2, $3, $4, $5, now() + interval '7 days'
       WHERE NOT EXISTS (SELECT 1 FROM users WHERE email = $2)
       ON CONFLICT (email) DO UPDATE SET
         token_hash = excluded.token_hash, first_name = excluded.first_name, last_name = excluded.last_name,
         sent_at = now(), opened_at = NULL, status = 'sent', expires_at = excluded.expires_at,
         resend_count = invitations.resend_count + 1
       WHERE $6 AND invitations.status IN ('sent', 'opened')
         AND NOT EXISTS (SELECT 1 FROM email_log WHERE invitation_id = invitations.id AND status = 'queued')
       RETURNING id`,
      [
        randomUUID(),
        input.email,
        input.first,
        input.last,
        tokenHash,
        input.resend,
      ],
    );
    if (!rows[0]) return { status: "existing" } as const;
    await client.query(
      "INSERT INTO email_log (id, to_email, kind, invitation_id) VALUES ($1, $2, 'invite', $3)",
      [message, input.email, rows[0].id],
    );
    return { status: "queued", message } as const;
  });
}

type Invitation = {
  email: string;
  first_name: string;
  last_name: string;
  status: string;
  expired: boolean;
};

export async function inspectInvitation(token: string) {
  if (!validToken(token)) return null;
  const tokenHash = hash(token);
  const { rows } = await db().query<Invitation>(
    `SELECT email, first_name, last_name, status, expires_at <= clock_timestamp() AS expired
     FROM invitations WHERE token_hash = $1`,
    [tokenHash],
  );
  if (rows[0]?.status === "sent" && !rows[0].expired) {
    await db().query(
      `UPDATE invitations SET status = 'opened', opened_at = COALESCE(opened_at, now())
       WHERE token_hash = $1 AND status = 'sent' AND expires_at > clock_timestamp()`,
      [tokenHash],
    );
  }
  return rows[0] ?? null;
}

export async function acceptInvitation(
  token: string,
  data: {
    name: string;
    timezone: string;
    terms: string;
    privacy: string;
  },
) {
  if (!validToken(token)) return null;
  return transaction(async (client) => {
    const { rows } = await client.query<{ id: string; email: string }>(
      `UPDATE invitations SET status = 'accepted', accepted_at = now()
       WHERE token_hash = $1 AND status IN ('sent', 'opened') AND expires_at > clock_timestamp()
       RETURNING id, email`,
      [hash(token)],
    );
    const invitation = rows[0];
    if (!invitation) return null;
    const user = await client.query<{ id: string }>(
      `INSERT INTO users (email, name, timezone, terms_version, privacy_version)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [invitation.email, data.name, data.timezone, data.terms, data.privacy],
    );
    const id = user.rows[0].id;
    await client.query("UPDATE invitations SET user_id = $1 WHERE id = $2", [
      id,
      invitation.id,
    ]);
    return newSession(client, id);
  });
}

async function allowRequest(
  client: PoolClient,
  key: string,
  seconds: number,
  limit: number,
) {
  const { rowCount } = await client.query(
    `INSERT INTO login_rate_limits (key, window_started_at, attempts)
     VALUES ($1, now(), 1)
     ON CONFLICT (key) DO UPDATE SET
       attempts = CASE WHEN login_rate_limits.window_started_at <= now() - $2 * interval '1 second'
                       THEN 1 ELSE login_rate_limits.attempts + 1 END,
       window_started_at = CASE WHEN login_rate_limits.window_started_at <= now() - $2 * interval '1 second'
                               THEN now() ELSE login_rate_limits.window_started_at END
     WHERE login_rate_limits.window_started_at <= now() - $2 * interval '1 second'
        OR login_rate_limits.attempts < $3`,
    [hash(key), seconds, limit],
  );
  return rowCount === 1;
}

export async function requestLogin(email: string, ip: string) {
  await transaction(async (client) => {
    if (
      !(await allowRequest(client, "ip:" + ip, 3600, 10)) ||
      !(await allowRequest(client, "email:" + email, 60, 1))
    )
      return;
    const { rows } = await client.query<{ id: string }>(
      "SELECT id FROM users WHERE email = $1 FOR NO KEY UPDATE",
      [email],
    );
    if (!rows[0]) return;
    const userId = rows[0].id;
    const message = randomUUID();
    const id = randomUUID();
    await client.query(
      "UPDATE login_tokens SET revoked_at = now() WHERE user_id = $1 AND used_at IS NULL AND revoked_at IS NULL",
      [userId],
    );
    await client.query(
      `INSERT INTO login_tokens (id, user_id, token_hash, expires_at)
       VALUES ($1, $2, $3, now() + interval '15 minutes')`,
      [id, userId, hash(emailToken("login", message))],
    );
    await client.query(
      "INSERT INTO email_log (id, to_email, kind, login_token_id) VALUES ($1, $2, 'login', $3)",
      [message, email, id],
    );
  });
}

export async function inspectLogin(token: string) {
  if (!validToken(token)) return null;
  const { rows } = await db().query<{ email: string; valid: boolean }>(
    `SELECT users.email, used_at IS NULL AND revoked_at IS NULL AND
       login_tokens.expires_at > clock_timestamp() AS valid
     FROM login_tokens JOIN users ON users.id = login_tokens.user_id WHERE token_hash = $1`,
    [hash(token)],
  );
  return rows[0] ?? null;
}

export async function redeemLogin(token: string) {
  if (!validToken(token)) return null;
  return transaction(async (client) => {
    const { rows } = await client.query<{
      user_id: string;
      onboarding_step: Step;
    }>(
      `UPDATE login_tokens SET used_at = now() FROM users
       WHERE token_hash = $1 AND used_at IS NULL AND revoked_at IS NULL
         AND expires_at > clock_timestamp() AND users.id = login_tokens.user_id
       RETURNING user_id, onboarding_step`,
      [hash(token)],
    );
    if (!rows[0]) return null;
    return {
      token: await newSession(client, rows[0].user_id),
      step: rows[0].onboarding_step,
    };
  });
}
