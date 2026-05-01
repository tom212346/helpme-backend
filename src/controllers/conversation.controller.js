// ─────────────────────────────────────────
// CONTROLLER CONVERSATION — HelpMe
// Liste des conversations
// ─────────────────────────────────────────

const pool = require('../config/db');

// ── Liste des conversations ───────────────
// GET /api/conversations
exports.getAll = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const role   = req.user.role;

    const field = role === 'client' ? 'c.client_id' : 'c.provider_id';

    const { rows } = await pool.query(
      `SELECT
         c.id,
         c.request_id,
         c.client_id,
         c.provider_id,
         c.last_message,
         c.last_message_at,
         c.created_at,
         -- Infos client
         uc.first_name AS client_first_name,
         uc.last_name  AS client_last_name,
         -- Infos prestataire
         up.first_name AS provider_first_name,
         up.last_name  AS provider_last_name,
         up.category,
         -- Compteur non lus
         COALESCE(un.count, 0) AS unread_count
       FROM conversations c
       JOIN users uc ON uc.id = c.client_id
       JOIN users up ON up.id = c.provider_id
       LEFT JOIN unread_counts un
         ON un.conversation_id = c.id AND un.user_id = $1
       WHERE ${field} = $1
       ORDER BY c.last_message_at DESC`,
      [userId]
    );

    res.json(rows.map(c => ({
      id:           c.id,
      requestId:    c.request_id,
      clientId:     c.client_id,
      clientName:   `${c.client_first_name} ${c.client_last_name}`,
      providerId:   c.provider_id,
      providerName: `${c.provider_first_name} ${c.provider_last_name}`,
      category:     c.category,
      lastMessage:  c.last_message,
      lastMessageAt: c.last_message_at,
      unreadCount:  parseInt(c.unread_count),
      createdAt:    c.created_at,
    })));
  } catch (err) {
    next(err);
  }
};

// ── Marquer comme lu ──────────────────────
// PATCH /api/conversations/:id/read
exports.markAsRead = async (req, res, next) => {
  try {
    const { id }  = req.params;
    const userId  = req.user.id;

    // Remettre compteur à 0
    await pool.query(
      `INSERT INTO unread_counts (conversation_id, user_id, count)
       VALUES ($1, $2, 0)
       ON CONFLICT (conversation_id, user_id)
       DO UPDATE SET count = 0`,
      [id, userId]
    );

    // Marquer tous les messages comme lus
    await pool.query(
      `UPDATE messages
       SET status = 'read'
       WHERE conversation_id = $1
         AND sender_id != $2
         AND status != 'read'`,
      [id, userId]
    );

    res.json({ message: 'Conversation marquée comme lue.' });
  } catch (err) {
    next(err);
  }
};