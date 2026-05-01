// ─────────────────────────────────────────
// CONTROLLER MESSAGE — HelpMe
// Lire et envoyer des messages
// ─────────────────────────────────────────

const pool = require('../config/db');

// ── Messages d'une conversation ───────────
// GET /api/messages/:conversationId
exports.getMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const userId             = req.user.id;

    // Vérifier que l'utilisateur participe à la conversation
    const { rows: conv } = await pool.query(
      `SELECT id FROM conversations
       WHERE id = $1
         AND (client_id = $2 OR provider_id = $2)`,
      [conversationId, userId]
    );

    if (conv.length === 0) {
      return res.status(403).json({ message: 'Accès refusé à cette conversation.' });
    }

    const { rows } = await pool.query(
      `SELECT
         m.id,
         m.conversation_id,
         m.sender_id,
         m.text,
         m.status,
         m.created_at,
         u.first_name,
         u.last_name
       FROM messages m
       JOIN users u ON u.id = m.sender_id
       WHERE m.conversation_id = $1
       ORDER BY m.created_at ASC`,
      [conversationId]
    );

    // Marquer les messages reçus comme "delivered"
    await pool.query(
      `UPDATE messages
       SET status = 'delivered'
       WHERE conversation_id = $1
         AND sender_id != $2
         AND status = 'sent'`,
      [conversationId, userId]
    );

    res.json(rows.map(m => ({
      id:             m.id,
      conversationId: m.conversation_id,
      senderId:       m.sender_id,
      senderName:     `${m.first_name} ${m.last_name}`,
      text:           m.text,
      status:         m.status,
      createdAt:      m.created_at,
    })));
  } catch (err) {
    next(err);
  }
};

// ── Envoyer un message ────────────────────
// POST /api/messages/:conversationId
exports.send = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const { text }           = req.body;
    const senderId           = req.user.id;

    // Vérifier participation
    const { rows: conv } = await pool.query(
      `SELECT id, client_id, provider_id
       FROM conversations
       WHERE id = $1 AND (client_id = $2 OR provider_id = $2)`,
      [conversationId, senderId]
    );

    if (conv.length === 0) {
      return res.status(403).json({ message: 'Accès refusé.' });
    }

    // Insérer le message
    const { rows } = await pool.query(
      `INSERT INTO messages (conversation_id, sender_id, text)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [conversationId, senderId, text]
    );

    const msg = rows[0];

    // Mettre à jour le dernier message de la conversation
    await pool.query(
      `UPDATE conversations
       SET last_message = $1, last_message_at = NOW()
       WHERE id = $2`,
      [text.slice(0, 100), conversationId]
    );

    // Incrémenter le compteur de non-lus pour l'autre participant
    const otherId = conv[0].client_id === senderId
      ? conv[0].provider_id
      : conv[0].client_id;

    await pool.query(
      `INSERT INTO unread_counts (conversation_id, user_id, count)
       VALUES ($1, $2, 1)
       ON CONFLICT (conversation_id, user_id)
       DO UPDATE SET count = unread_counts.count + 1`,
      [conversationId, otherId]
    );

    res.status(201).json({
      id:             msg.id,
      conversationId: msg.conversation_id,
      senderId:       msg.sender_id,
      text:           msg.text,
      status:         msg.status,
      createdAt:      msg.created_at,
    });
  } catch (err) {
    next(err);
  }
};