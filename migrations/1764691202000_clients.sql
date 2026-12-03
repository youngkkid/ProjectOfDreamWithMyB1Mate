-- Up Migration
CREATE TABLE clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  creation_key uuid NOT NULL,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  name_normalized text NOT NULL,
  telegram_username text CHECK (telegram_username ~ '^[A-Za-z0-9_]{5,32}$'),
  phone_e164 text CHECK (phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  about_note text CHECK (char_length(about_note) <= 2000),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'archived')),
  archived_at timestamptz,
  created_via text NOT NULL DEFAULT 'manual' CHECK (created_via IN ('manual', 'booking')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, creation_key)
);

CREATE INDEX clients_owner_name ON clients (user_id, name_normalized, id);

CREATE TABLE client_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid NOT NULL REFERENCES clients (id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('created', 'status_changed')),
  payload jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX client_events_created_once ON client_events (client_id) WHERE type = 'created';

-- Down Migration
DROP TABLE client_events, clients;
