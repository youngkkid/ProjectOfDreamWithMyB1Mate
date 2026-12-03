-- Up Migration
CREATE TABLE working_hours (
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  weekday smallint NOT NULL CHECK (weekday BETWEEN 1 AND 7),
  enabled boolean NOT NULL,
  start_time time,
  end_time time,
  PRIMARY KEY (user_id, weekday),
  CHECK (
    (enabled AND start_time IS NOT NULL AND end_time IS NOT NULL
      AND end_time > start_time AND end_time < time '24:00')
    OR (NOT enabled AND start_time IS NULL AND end_time IS NULL)
  )
);

-- Down Migration
DROP TABLE working_hours;
