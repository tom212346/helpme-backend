// ─────────────────────────────────────────
// CONTROLLER USER — HelpMe
// Profil, localisation, disponibilité
// ─────────────────────────────────────────

const pool = require('../config/db');

// ── Mettre à jour le profil ───────────────
exports.updateProfile = async (req, res, next) => {
  try {
    const { firstName, lastName, phone, bio, price } = req.body;
    const userId = req.user.id;

    const { rows } = await pool.query(
      `UPDATE users
       SET first_name = COALESCE($1, first_name),
           last_name  = COALESCE($2, last_name),
           phone      = COALESCE($3, phone),
           bio        = COALESCE($4, bio),
           price      = COALESCE($5, price),
           updated_at = NOW()
       WHERE id = $6
       RETURNING id, first_name, last_name, phone, bio, price`,
      [firstName, lastName, phone, bio, price, userId]
    );

    const u = rows[0];
    res.json({
      id:        u.id,
      firstName: u.first_name,
      lastName:  u.last_name,
      phone:     u.phone,
      bio:       u.bio,
      price:     u.price,
    });
  } catch (err) {
    next(err);
  }
};

// ── Mettre à jour la localisation ─────────
exports.updateLocation = async (req, res, next) => {
  try {
    const { lat, lng } = req.body;

    if (!lat || !lng) {
      return res.status(400).json({ message: 'lat et lng sont requis.' });
    }

    await pool.query(
      `UPDATE users
       SET lat = $1, lng = $2,
           location_updated_at = NOW(),
           updated_at = NOW()
       WHERE id = $3`,
      [lat, lng, req.user.id]
    );

    res.json({ message: 'Localisation mise à jour.', lat, lng });
  } catch (err) {
    next(err);
  }
};

// ── Toggle disponibilité (prestataire) ────
exports.updateAvailability = async (req, res, next) => {
  try {
    const { available } = req.body;

    if (typeof available !== 'boolean') {
      return res.status(400).json({ message: 'available (boolean) requis.' });
    }

    await pool.query(
      `UPDATE users SET available = $1, updated_at = NOW() WHERE id = $2`,
      [available, req.user.id]
    );

    res.json({ message: `Statut mis à jour.`, available });
  } catch (err) {
    next(err);
  }
};

// ── Profil public d'un utilisateur ────────
exports.getPublicProfile = async (req, res, next) => {
  try {
    const { id } = req.params;

    const { rows } = await pool.query(
      `SELECT id, role, first_name, last_name,
              category, price, provider_type, bio,
              available, rating, review_count, completed_missions,
              lat, lng, avatar_url, created_at
       FROM users WHERE id = $1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Utilisateur introuvable.' });
    }

    const u = rows[0];
    res.json({
      id:                u.id,
      role:              u.role,
      firstName:         u.first_name,
      lastName:          u.last_name,
      category:          u.category,
      price:             u.price,
      type:              u.provider_type,
      bio:               u.bio,
      available:         u.available,
      rating:            parseFloat(u.rating) || 0,
      reviewCount:       u.review_count,
      completedMissions: u.completed_missions,
      location:          u.lat ? { lat: u.lat, lng: u.lng } : null,
      avatarUrl:         u.avatar_url,
      createdAt:         u.created_at,
    });
  } catch (err) {
    next(err);
  }
};