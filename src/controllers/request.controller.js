// ─────────────────────────────────────────
// CONTROLLER REQUEST — HelpMe
// Créer, accepter, refuser, compléter
// ─────────────────────────────────────────

const pool = require('../config/db');

// ── Créer une demande ─────────────────────
// POST /api/requests
exports.create = async (req, res, next) => {
  try {
    const { providerId, description, isEmergency = false, timeSlot } = req.body;
    const clientId = req.user.id;

    // Vérifier que le prestataire existe et est disponible
    const { rows: prov } = await pool.query(
      `SELECT id, available FROM users
       WHERE id = $1 AND role = 'provider'`,
      [providerId]
    );

    if (prov.length === 0) {
      return res.status(404).json({ message: 'Prestataire introuvable.' });
    }
    if (!prov[0].available && !isEmergency) {
      return res.status(400).json({ message: 'Ce prestataire est indisponible.' });
    }

    const { rows } = await pool.query(
      `INSERT INTO requests
         (client_id, provider_id, description, is_emergency, time_slot)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [clientId, providerId, description, isEmergency, timeSlot || null]
    );

    const r = rows[0];
    res.status(201).json({
      id:          r.id,
      clientId:    r.client_id,
      providerId:  r.provider_id,
      description: r.description,
      isEmergency: r.is_emergency,
      timeSlot:    r.time_slot,
      status:      r.status,
      expiresAt:   r.expires_at,
      createdAt:   r.created_at,
    });
  } catch (err) {
    next(err);
  }
};

// ── Accepter une demande ──────────────────
// PATCH /api/requests/:id/accept
exports.accept = async (req, res, next) => {
  try {
    const { id }    = req.params;
    const providerId = req.user.id;

    const { rows } = await pool.query(
      `UPDATE requests
       SET status = 'accepted', accepted_at = NOW(), updated_at = NOW()
       WHERE id = $1
         AND provider_id = $2
         AND status = 'pending'
         AND expires_at > NOW()
       RETURNING *`,
      [id, providerId]
    );

    if (rows.length === 0) {
      return res.status(400).json({
        message: 'Demande introuvable, expirée ou déjà traitée.',
      });
    }

    const r = rows[0];

    // Créer automatiquement la conversation
    const { rows: conv } = await pool.query(
      `INSERT INTO conversations
         (request_id, client_id, provider_id, last_message)
       VALUES ($1, $2, $3, 'Demande acceptée ! Discutez maintenant.')
       ON CONFLICT (request_id) DO NOTHING
       RETURNING *`,
      [r.id, r.client_id, r.provider_id]
    );

    // Incrémenter les missions complétées (sera mis à jour à la complétion)
    res.json({
      message:        'Demande acceptée.',
      request:        { id: r.id, status: r.status },
      conversationId: conv[0]?.id ?? null,
    });
  } catch (err) {
    next(err);
  }
};

// ── Refuser une demande ───────────────────
// PATCH /api/requests/:id/refuse
exports.refuse = async (req, res, next) => {
  try {
    const { id }     = req.params;
    const providerId = req.user.id;

    const { rows } = await pool.query(
      `UPDATE requests
       SET status = 'refused', refused_at = NOW(), updated_at = NOW()
       WHERE id = $1
         AND provider_id = $2
         AND status = 'pending'
       RETURNING id`,
      [id, providerId]
    );

    if (rows.length === 0) {
      return res.status(400).json({ message: 'Demande introuvable ou déjà traitée.' });
    }

    res.json({ message: 'Demande refusée.' });
  } catch (err) {
    next(err);
  }
};

// ── Compléter une mission ─────────────────
// PATCH /api/requests/:id/complete
exports.complete = async (req, res, next) => {
  try {
    const { id }   = req.params;
    const clientId = req.user.id;

    const { rows } = await pool.query(
      `UPDATE requests
       SET status = 'completed', completed_at = NOW(), updated_at = NOW()
       WHERE id = $1
         AND client_id = $2
         AND status = 'accepted'
       RETURNING provider_id`,
      [id, clientId]
    );

    if (rows.length === 0) {
      return res.status(400).json({ message: 'Demande introuvable ou non acceptée.' });
    }

    // Incrémenter le compteur de missions
    await pool.query(
      `UPDATE users
       SET completed_missions = completed_missions + 1, updated_at = NOW()
       WHERE id = $1`,
      [rows[0].provider_id]
    );

    res.json({ message: 'Mission marquée comme terminée.' });
  } catch (err) {
    next(err);
  }
};

// ── Missions du prestataire connecté ──────
// GET /api/requests/my-missions
exports.getMyMissions = async (req, res, next) => {
  try {
    const providerId = req.user.id;
    const { status } = req.query;

    let query = `
      SELECT
        r.id, r.description, r.is_emergency, r.time_slot,
        r.status, r.created_at, r.accepted_at, r.completed_at,
        u.first_name AS client_first_name,
        u.last_name  AS client_last_name,
        u.phone      AS client_phone
      FROM requests r
      JOIN users u ON u.id = r.client_id
      WHERE r.provider_id = $1
    `;
    const params = [providerId];

    if (status && status !== 'all') {
      params.push(status);
      query += ` AND r.status = $${params.length}`;
    }

    query += ' ORDER BY r.created_at DESC';

    const { rows } = await pool.query(query, params);

    res.json(rows.map(r => ({
      id:          r.id,
      clientName:  `${r.client_first_name} ${r.client_last_name}`,
      clientPhone: r.client_phone,
      description: r.description,
      isEmergency: r.is_emergency,
      timeSlot:    r.time_slot,
      status:      r.status,
      createdAt:   r.created_at,
      acceptedAt:  r.accepted_at,
      completedAt: r.completed_at,
    })));
  } catch (err) {
    next(err);
  }
};

// ── Demandes du client connecté ───────────
// GET /api/requests/my-requests
exports.getMyRequests = async (req, res, next) => {
  try {
    const clientId = req.user.id;

    const { rows } = await pool.query(
      `SELECT
         r.id, r.description, r.is_emergency,
         r.status, r.created_at,
         u.first_name AS provider_first_name,
         u.last_name  AS provider_last_name,
         u.category
       FROM requests r
       JOIN users u ON u.id = r.provider_id
       WHERE r.client_id = $1
       ORDER BY r.created_at DESC`,
      [clientId]
    );

    res.json(rows.map(r => ({
      id:           r.id,
      providerName: `${r.provider_first_name} ${r.provider_last_name}`,
      category:     r.category,
      description:  r.description,
      isEmergency:  r.is_emergency,
      status:       r.status,
      createdAt:    r.created_at,
    })));
  } catch (err) {
    next(err);
  }
};