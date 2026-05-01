// Migration 001 — Table users
const sql = `

-- ── Extension UUID ────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── Table users ───────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id            UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  role          VARCHAR(10)   NOT NULL CHECK (role IN ('client', 'provider')),
  first_name    VARCHAR(100)  NOT NULL,
  last_name     VARCHAR(100)  NOT NULL,
  phone         VARCHAR(20)   NOT NULL UNIQUE,
  email         VARCHAR(255)  NOT NULL UNIQUE,
  password_hash VARCHAR(255)  NOT NULL,
  avatar_url    TEXT,

  -- Champs prestataire uniquement
  category      VARCHAR(50),
  price         INTEGER,
  provider_type VARCHAR(20)   CHECK (provider_type IN ('professional', 'self-taught')),
  bio           TEXT,
  available     BOOLEAN       DEFAULT true,
  rating        NUMERIC(3,1)  DEFAULT 0,
  review_count  INTEGER       DEFAULT 0,
  completed_missions INTEGER  DEFAULT 0,

  -- Localisation
  lat           NUMERIC(10,7),
  lng           NUMERIC(10,7),
  location_updated_at TIMESTAMPTZ,

  -- FCM
  fcm_token     TEXT,

  created_at    TIMESTAMPTZ   DEFAULT NOW(),
  updated_at    TIMESTAMPTZ   DEFAULT NOW()
);

-- ── Index ─────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_users_role      ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_email     ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_category  ON users(category);
CREATE INDEX IF NOT EXISTS idx_users_available ON users(available);

-- ── Trigger updated_at ────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
`;

module.exports = { sql, name: '001_create_users' };