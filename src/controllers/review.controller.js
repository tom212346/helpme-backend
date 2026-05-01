// ─────────────────────────────────────────
// CONTROLLER REVIEW — HelpMe
// Créer et lire les avis
// ─────────────────────────────────────────

const pool = require('../config/db');

// ── Créer un avis ─────────────────────────
// POST /api/reviews
exports.create = async (req, res, next) => {
  try {
    const { providerId, requestId, rating, comment, missionType } = req.body;
    const clientId = req.user.id;

    // Vérifier que la demande est bien complétée et appartient au client
    const { rows: req_ } = await pool.query(
      `SELECT id FROM requests
       WHERE id = $1
         AND client_id = $2
         AND provider_id = $3
         AND status IN ('accepted', 'completed')`,
      [requestId, clientId, providerId]
    );

    if (req_.length === 0) {
      return res.status(400).json({
        message: 'Vous ne pouvez noter que les prestataires avec qui vous avez eu une mission.',
      });
    }

    const { rows } = await pool.query(
      `INSERT INTO reviews
         (provider_id, client_id, request_id, rating, comment, mission_type)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [providerId, clientId, requestId, rating, comment || null, missionType || null]
    );

    // La note moyenne est recalculée automatiquement par le trigger PostgreSQL

    res.status(201).json({
      id:          rows[0].id,
      providerId:  rows[0].provider_id,
      clientId:    rows[0].client_id,
      rating:      rows[0].rating,
      comment:     rows[0].comment,
      missionType: rows[0].mission_type,
      createdAt:   rows[0].created_at,
    });
  } catch (err) {
    next(err);
  }
};

// ── Avis d'un prestataire ─────────────────
// GET /api/reviews/:providerId
exports.getByProvider = async (req, res, next) => {
  try {
    const { providerId } = req.params;

    const { rows } = await pool.query(
      `SELECT
         r.id,
         r.rating,
         r.comment,
         r.mission_type,
         r.created_at,
         u.first_name AS client_first_name,
         u.last_name  AS client_last_name
       FROM reviews r
       JOIN users u ON u.id = r.client_id
       WHERE r.provider_id = $1
       ORDER BY r.created_at DESC`,
      [providerId]
    );

    res.json(rows.map(r => ({
      id:          r.id,
      clientName:  `${r.client_first_name} ${r.client_last_name[0]}.`,
      rating:      r.rating,
      comment:     r.comment,
      missionType: r.mission_type,
      createdAt:   r.created_at,
    })));
  } catch (err) {
    next(err);
  }
};