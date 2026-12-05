-- Esquema idempotente: se puede ejecutar varias veces sin problemas.
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE IF NOT EXISTS users (
  id            BIGSERIAL PRIMARY KEY,
  name          TEXT        NOT NULL,
  email         TEXT        NOT NULL UNIQUE,
  phone         TEXT,
  password_hash TEXT        NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS appointments (
  id           BIGSERIAL PRIMARY KEY,
  user_id      BIGINT      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  professional TEXT        NOT NULL CHECK (professional IN ('ortodoncista', 'implantologo')),
  service      TEXT        NOT NULL,
  teeth        INTEGER     NOT NULL DEFAULT 1 CHECK (teeth BETWEEN 1 AND 4),
  starts_at    TIMESTAMPTZ NOT NULL,
  ends_at      TIMESTAMPTZ NOT NULL,
  status       TEXT        NOT NULL DEFAULT 'confirmada' CHECK (status IN ('confirmada', 'cancelada')),
  notes        TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  -- Un profesional no puede tener dos horas confirmadas que se crucen.
  CONSTRAINT no_overlap_professional EXCLUDE USING gist (
    professional WITH =, tstzrange(starts_at, ends_at) WITH &&
  ) WHERE (status = 'confirmada'),
  -- Un paciente tampoco puede estar en dos horas a la vez.
  CONSTRAINT no_overlap_patient EXCLUDE USING gist (
    user_id WITH =, tstzrange(starts_at, ends_at) WITH &&
  ) WHERE (status = 'confirmada')
);

CREATE INDEX IF NOT EXISTS appointments_user_idx ON appointments (user_id, starts_at);
CREATE INDEX IF NOT EXISTS appointments_start_idx ON appointments (starts_at);
