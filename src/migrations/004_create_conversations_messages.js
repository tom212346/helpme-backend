// Migration 004 — Tables conversations + messages
const sql = `

-- ── Conversations ──────────────────────────────
CREATE TABLE IF NOT EXISTS conversations (
  id           UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  request_id   UUID        NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  client_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  provider_id  UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  last_message TEXT,
  last_message_at TIMESTAMPTZ DEFAULT NOW(),
  created_at   TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(request_id)
);

-- ── Index ─────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_conv_client   ON conversations(client_id);
CREATE INDEX IF NOT EXISTS idx_conv_provider ON conversations(provider_id);
CREATE INDEX IF NOT EXISTS idx_conv_last_msg ON conversations(last_message_at DESC);

-- ── Messages ───────────────────────────────────
CREATE TABLE IF NOT EXISTS messages (
  id              UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  conversation_id UUID        NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id       UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text            TEXT        NOT NULL CHECK (char_length(text) <= 500),
  status          VARCHAR(10) NOT NULL DEFAULT 'sent'
                              CHECK (status IN ('sent','delivered','read')),
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- ── Index ─────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_messages_conv    ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender  ON messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_created ON messages(created_at ASC);

-- ── Compteur non lus ───────────────────────────
CREATE TABLE IF NOT EXISTS unread_counts (
  conversation_id UUID    NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id         UUID    NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  count           INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (conversation_id, user_id)
);
`;

module.exports = { sql, name: '004_create_conversations_messages' };