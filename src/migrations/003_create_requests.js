// Migration 003 — Table requests
const sql = `

CREATE TABLE IF NOT EXISTS requests (
  id           UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider_id  UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  description  TEXT        NOT NULL,
  is_emergency BOOLEAN     DEFAULT false,
  time_slot    VARCHAR(50),
  status       VARCHAR(20) NOT NULL DEFAULT 'pending'
                           CHECK (status IN ('pending','accepted','refused','completed','expired')),
  accepted_at  TIMESTAMPTZ,
  refused_at   TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  expires_at   TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '30 seconds'),
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);

-- ── Index ─────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_requests_client   ON requests(client_id);
CREATE INDEX IF NOT EXISTS idx_requests_provider ON requests(provider_id);
CREATE INDEX IF NOT EXISTS idx_requests_status   ON requests(status);
CREATE INDEX IF NOT EXISTS idx_requests_created  ON requests(created_at DESC);

-- ── Trigger updated_at ────────────────────────
CREATE TRIGGER requests_updated_at
  BEFORE UPDATE ON requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ── Expiration automatique (fonction) ─────────
CREATE OR REPLACE FUNCTION expire_old_requests()
RETURNS void AS $$
BEGIN
  UPDATE requests
  SET status = 'expired', updated_at = NOW()
  WHERE status = 'pending'
    AND expires_at < NOW();
END;
$$ LANGUAGE plpgsql;
`;

module.exports = { sql, name: '003_create_requests' };