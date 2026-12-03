import { normalizeClientName, type ClientInput } from "./client-input";
import { db, transaction } from "./db";

export type ClientRecord = ClientInput & {
  id: string;
  status: "active" | "paused" | "archived";
};

const columns =
  "id, name, telegram_username AS telegram, phone_e164 AS phone, about_note AS about, status";

export async function listClients(owner: string) {
  const { rows } = await db().query<ClientRecord>(
    `SELECT ${columns} FROM clients WHERE user_id = $1 ORDER BY name_normalized, id`,
    [owner],
  );
  return rows;
}

export async function findClient(owner: string, id: string) {
  const { rows } = await db().query<ClientRecord & { created: Date }>(
    `SELECT ${columns}, (
       SELECT created_at FROM client_events WHERE client_id = clients.id AND type = 'created'
     ) AS created
     FROM clients WHERE user_id = $1 AND id = $2`,
    [owner, id],
  );
  return rows[0] ?? null;
}

export async function createClientRecord(
  owner: string,
  key: string,
  input: ClientInput,
) {
  return transaction(async (client) => {
    const inserted = await client.query<ClientRecord>(
      `INSERT INTO clients (user_id, creation_key, name, name_normalized, telegram_username, phone_e164, about_note)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT (user_id, creation_key) DO NOTHING
       RETURNING ${columns}`,
      [
        owner,
        key,
        input.name,
        normalizeClientName(input.name),
        input.telegram,
        input.phone,
        input.about,
      ],
    );
    const record = inserted.rows[0];
    if (record) {
      await client.query(
        "INSERT INTO client_events (client_id, type) VALUES ($1, 'created')",
        [record.id],
      );
      return { record, created: true };
    }
    const result = await client.query<ClientRecord>(
      `SELECT ${columns} FROM clients WHERE user_id = $1 AND creation_key = $2`,
      [owner, key],
    );
    return { record: result.rows[0], created: false };
  });
}

export async function editClientRecord(
  owner: string,
  id: string,
  input: ClientInput,
) {
  const { rows } = await db().query<ClientRecord>(
    `UPDATE clients SET
       name = $3, name_normalized = $4, telegram_username = $5, phone_e164 = $6,
       about_note = $7, updated_at = now()
     WHERE user_id = $1 AND id = $2 RETURNING ${columns}`,
    [
      owner,
      id,
      input.name,
      normalizeClientName(input.name),
      input.telegram,
      input.phone,
      input.about,
    ],
  );
  return rows[0] ?? null;
}
