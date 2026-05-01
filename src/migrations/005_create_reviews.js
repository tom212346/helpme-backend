// Migration 005 — Table reviews
const sql = `

CREATE TABLE IF NOT EXISTS reviews (
  id           UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  provider_id  UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  client_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  request_id   UUID        NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  rating       INTEGER     NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment      TEXT        CHECK (char_length(comment) <= 500),
  mission_type VARCHAR(100),
  created_at   TIMESTAMPTZ DEFAULT NOW(),

  -- Un client peut noter une seule fois par demande
  UNIQUE(client_id, request_id)
);

-- ── Index ─────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_reviews_provider ON reviews(provider_id);
CREATE INDEX IF NOT EXISTS idx_reviews_client   ON reviews(client_id);
CREATE INDEX IF NOT EXISTS idx_reviews_created  ON reviews(created_at DESC);

-- ── Fonction recalcul note moyenne ────────────
CREATE OR REPLACE FUNCTION recalculate_provider_rating()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE users
  SET
    rating       = (
      SELECT ROUND(AVG(rating)::numeric, 1)
      FROM reviews
      WHERE provider_id = NEW.provider_id
    ),
    review_count = (
      SELECT COUNT(*) FROM reviews WHERE provider_id = NEW.provider_id
    ),
    updated_at   = NOW()
  WHERE id = NEW.provider_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ── Trigger recalcul automatique ──────────────
CREATE TRIGGER reviews_recalculate_rating
  AFTER INSERT OR UPDATE ON reviews
  FOR EACH ROW EXECUTE FUNCTION recalculate_provider_rating();
`;

module.exports = { sql, name: '005_create_reviews' };