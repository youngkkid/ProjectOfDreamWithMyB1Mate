-- Up Migration
CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL CHECK (email = lower(btrim(email))),
  name text NOT NULL,
  is_admin boolean NOT NULL DEFAULT false,
  timezone text NOT NULL,
  profession text CHECK (profession IN ('tutor', 'trainer', 'mentor', 'other')),
  profession_other text,
  onboarding_step text NOT NULL DEFAULT 'profession'
    CHECK (onboarding_step IN ('profession', 'services', 'hours', 'telegram', 'done')),
  onboarding_completed_at timestamptz,
  service_drafts jsonb,
  terms_version text NOT NULL,
  privacy_version text NOT NULL,
  terms_accepted_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE invitations (
  id uuid PRIMARY KEY,
  email text UNIQUE NOT NULL CHECK (email = lower(btrim(email))),
  first_name text NOT NULL,
  last_name text NOT NULL,
  token_hash text UNIQUE NOT NULL,
  status text NOT NULL DEFAULT 'sent' CHECK (status IN ('sent', 'opened', 'accepted', 'revoked')),
  expires_at timestamptz NOT NULL,
  sent_at timestamptz NOT NULL DEFAULT now(),
  opened_at timestamptz,
  accepted_at timestamptz,
  revoked_at timestamptz,
  resend_count integer NOT NULL DEFAULT 0,
  user_id uuid REFERENCES users
);

CREATE TABLE login_tokens (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users,
  token_hash text UNIQUE NOT NULL,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX login_tokens_user_pending ON login_tokens (user_id)
  WHERE used_at IS NULL AND revoked_at IS NULL;

CREATE TABLE sessions (
  token_hash text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users,
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  duration_min integer NOT NULL CHECK (duration_min BETWEEN 5 AND 480),
  price_kopecks bigint NOT NULL CHECK (price_kopecks BETWEEN 0 AND 9007199254740900 AND price_kopecks % 100 = 0),
  format text NOT NULL CHECK (format IN ('individual', 'group')),
  max_participants integer,
  CHECK ((format = 'individual' AND max_participants IS NULL)
    OR (format = 'group' AND max_participants IS NOT NULL AND max_participants BETWEEN 2 AND 50)),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX services_user_id ON services (user_id);

CREATE TABLE email_log (
  id uuid PRIMARY KEY,
  to_email text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('invite', 'login')),
  invitation_id uuid REFERENCES invitations,
  login_token_id uuid REFERENCES login_tokens,
  CHECK ((kind = 'invite' AND invitation_id IS NOT NULL AND login_token_id IS NULL)
    OR (kind = 'login' AND login_token_id IS NOT NULL AND invitation_id IS NULL)),
  status text NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'sent', 'failed')),
  provider_message_id text,
  created_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
CREATE INDEX email_log_pending ON email_log (created_at) WHERE status = 'queued';
CREATE INDEX email_log_invitation ON email_log (invitation_id, created_at DESC);

CREATE TABLE login_rate_limits (
  key text PRIMARY KEY,
  window_started_at timestamptz NOT NULL,
  attempts integer NOT NULL CHECK (attempts > 0)
);

-- Down Migration
DROP TABLE login_rate_limits, email_log, services, sessions, login_tokens, invitations, users;
