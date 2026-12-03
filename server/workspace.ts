import type { PoolClient } from "pg";
import type { Account } from "./auth.ts";
import { db, transaction } from "./db.ts";
import {
  readDraft,
  readService,
  type Profession,
  type ServiceInput,
} from "./validation.ts";

type ServiceRow = {
  id: string;
  name: string;
  duration_min: number;
  price_kopecks: string;
  format: string;
  max_participants: number | null;
};

function serviceFromRow(row: ServiceRow): ServiceInput {
  return {
    id: row.id,
    name: row.name,
    minutes: row.duration_min,
    price: String(Number(row.price_kopecks) / 100),
    group: row.format === "group",
    capacity: row.max_participants ?? 2,
  };
}

export async function listServices(owner: string) {
  const { rows } = await db().query<ServiceRow>(
    "SELECT * FROM services WHERE user_id = $1 ORDER BY created_at, id",
    [owner],
  );
  return rows.map(serviceFromRow);
}

export async function findService(owner: string, id: string) {
  const { rows } = await db().query<ServiceRow>(
    "SELECT * FROM services WHERE user_id = $1 AND id = $2",
    [owner, id],
  );
  return rows[0] ? serviceFromRow(rows[0]) : null;
}

type ValidService = NonNullable<ReturnType<typeof readService>>;

async function updateService(
  client: PoolClient,
  owner: string,
  id: string,
  service: ValidService,
) {
  const { rows } = await client.query<ServiceRow>(
    `UPDATE services SET name = $3, duration_min = $4, price_kopecks = $5, format = $6, max_participants = $7
     WHERE user_id = $1 AND id = $2 RETURNING *`,
    [
      owner,
      id,
      service.name,
      service.minutes,
      service.priceKopecks,
      service.format,
      service.capacity,
    ],
  );
  return rows[0] ? serviceFromRow(rows[0]) : null;
}

export async function editService(
  owner: string,
  id: string,
  service: ValidService,
) {
  return transaction(async (client) => {
    await client.query("SELECT id FROM users WHERE id = $1 FOR NO KEY UPDATE", [
      owner,
    ]);
    return updateService(client, owner, id, service);
  });
}

export async function saveProfession(
  owner: string,
  profession: Profession,
  other: string | null,
) {
  await db().query(
    "UPDATE users SET profession = $2, profession_other = $3, onboarding_step = 'services' WHERE id = $1",
    [owner, profession, other],
  );
}

export async function saveServices(owner: string, services: ValidService[]) {
  return transaction(async (client) => {
    const user = await client.query<{ profession: string | null }>(
      "SELECT profession FROM users WHERE id = $1 FOR NO KEY UPDATE",
      [owner],
    );
    if (!user.rows[0]?.profession) return "profession_required";
    const ids = services.flatMap(({ id }) => (id ? [id] : []));
    const records = await client.query<{ id: string }>(
      "SELECT id FROM services WHERE user_id = $1",
      [owner],
    );
    const owned = new Set(records.rows.map(({ id }) => id));
    if (new Set(ids).size !== ids.length || ids.some((id) => !owned.has(id)))
      return "not_found";
    await client.query(
      "DELETE FROM services WHERE user_id = $1 AND NOT (id = ANY($2::uuid[]))",
      [owner, ids],
    );
    for (const service of services) {
      if (service.id) {
        await updateService(client, owner, service.id, service);
      } else {
        await client.query(
          `INSERT INTO services (user_id, name, duration_min, price_kopecks, format, max_participants)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [
            owner,
            service.name,
            service.minutes,
            service.priceKopecks,
            service.format,
            service.capacity,
          ],
        );
      }
    }
    await client.query(
      "UPDATE users SET onboarding_step = 'hours', service_drafts = NULL WHERE id = $1",
      [owner],
    );
    return "saved";
  });
}

export type Draft = ServiceInput & { touched: boolean };
type DraftSet = { profession: Profession; services: Draft[] };

export function parseDrafts(value: unknown): Draft[] | null {
  if (!Array.isArray(value) || !value.length) return null;
  const drafts: Draft[] = [];
  for (const item of value) {
    const draft = readDraft(item);
    if (!draft || typeof item.touched !== "boolean") return null;
    drafts.push({ ...draft, touched: item.touched });
  }
  return drafts;
}

export async function saveDrafts(owner: string, drafts: Draft[]) {
  await db().query(
    `UPDATE users SET service_drafts = jsonb_build_object('profession', profession, 'services', $2::jsonb)
     WHERE id = $1 AND profession IS NOT NULL`,
    [owner, JSON.stringify(drafts)],
  );
}

const templates: Record<Profession, [string, number, number?][]> = {
  tutor: [
    ["Урок", 60],
    ["Пробный урок", 30],
  ],
  trainer: [
    ["Персональная тренировка", 60],
    ["Групповая тренировка", 60, 10],
  ],
  mentor: [
    ["Консультация", 60],
    ["Знакомство", 30],
  ],
  other: [["", 60]],
};

export async function serviceEditor(account: Account): Promise<Draft[]> {
  const saved = await listServices(account.id);
  const known = new Set(saved.map(({ id }) => id));
  const drafts = account.service_drafts as DraftSet | null;
  if (drafts?.profession === account.profession) {
    const rows = drafts.services.filter(
      (entry) => !entry.id || known.has(entry.id),
    );
    if (rows.length) return rows;
  }
  const touched =
    drafts?.services.filter(
      (entry) => entry.touched && (!entry.id || known.has(entry.id)),
    ) ?? [];
  const represented = new Set(touched.map(({ id }) => id));
  const kept = [
    ...touched,
    ...saved
      .filter(({ id }) => !represented.has(id))
      .map((row) => ({ ...row, touched: true })),
  ];
  if (saved.length && !drafts) return kept;
  return [
    ...kept,
    ...templates[account.profession ?? "other"].map(
      ([name, minutes, capacity]) => ({
        name,
        minutes,
        capacity: capacity ?? 2,
        group: capacity !== undefined,
        price: "",
        touched: false,
      }),
    ),
  ];
}
