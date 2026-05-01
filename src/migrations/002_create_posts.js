// Migration 002 — Table posts
const sql = `

CREATE TABLE IF NOT EXISTS posts (
  id           UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  provider_id  UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  description  TEXT         NOT NULL,
  price        INTEGER      NOT NULL,
  image_url    TEXT,
  likes_count  INTEGER      DEFAULT 0,
  comment_count INTEGER     DEFAULT 0,
  created_at   TIMESTAMPTZ  DEFAULT NOW(),
  updated_at   TIMESTAMPTZ  DEFAULT NOW()
);

-- ── Index ─────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_posts_provider ON posts(provider_id);
CREATE INDEX IF NOT EXISTS idx_posts_created  ON posts(created_at DESC);

-- ── Table likes ───────────────────────────────
CREATE TABLE IF NOT EXISTS post_likes (
  post_id    UUID  NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
  user_id    UUID  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (post_id, user_id)
);

-- ── Trigger updated_at ────────────────────────
CREATE TRIGGER posts_updated_at
  BEFORE UPDATE ON posts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
`;

module.exports = { sql, name: '002_create_posts' };