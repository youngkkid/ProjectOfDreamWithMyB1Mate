import { db, transaction } from "./db";
import { defaultWorkingHours, type WorkingDay } from "./validation";

export async function workingHours(owner: string) {
  const { rows } = await db().query<WorkingDay & { weekday: number }>(
    `SELECT weekday, enabled AS active, left(start_time::text, 5) AS "from",
            left(end_time::text, 5) AS "to"
     FROM working_hours WHERE user_id = $1`,
    [owner],
  );
  return defaultWorkingHours.map((fallback, index) => {
    const saved = rows.find(({ weekday }) => weekday === index + 1);
    return saved
      ? {
          active: saved.active,
          from: saved.from ?? fallback.from,
          to: saved.to ?? fallback.to,
        }
      : fallback;
  });
}

export async function saveWorkingHours(
  owner: string,
  input: { zone: string; days: WorkingDay[] | null },
) {
  return transaction(async (client) => {
    const result = await client.query(
      `UPDATE users SET timezone = $2, onboarding_step = 'telegram'
       WHERE id = $1 AND onboarding_step IN ('hours', 'telegram')`,
      [owner, input.zone],
    );
    if (!result.rowCount) return false;
    if (input.days) {
      const days = input.days.map((day, index) => ({
        weekday: index + 1,
        enabled: day.active,
        start_time: day.active ? day.from : null,
        end_time: day.active ? day.to : null,
      }));
      await client.query(
        `INSERT INTO working_hours (user_id, weekday, enabled, start_time, end_time)
         SELECT $1, weekday, enabled, start_time, end_time
         FROM jsonb_to_recordset($2::jsonb) AS day(weekday smallint, enabled boolean, start_time time, end_time time)
         ON CONFLICT (user_id, weekday) DO UPDATE SET
           enabled = excluded.enabled, start_time = excluded.start_time, end_time = excluded.end_time`,
        [owner, JSON.stringify(days)],
      );
    }
    return true;
  });
}
