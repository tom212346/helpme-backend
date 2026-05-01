// ─────────────────────────────────────────
// CONTROLLER PROVIDER — HelpMe
// Recherche prestataires proches
// ─────────────────────────────────────────

const pool                   = require('../config/db');
const { filterByRadius }     = require('../services/haversine');

// ── Prestataires proches ──────────────────
// GET /api/providers/nearby?lat=&lng=&radius=&category=
exports.getNearby = async (req, res, next) => {
  try {
    const { lat, lng, radius = 10, category } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ message: 'lat et lng sont requis.' });
    }

    // Récupérer tous les prestataires disponibles
    let query  = `
      SELECT id, first_name, last_name, category, price,
             provider_type, bio, available, rating,
             review_count, completed_missions, lat, lng, avatar_url
      FROM users
      WHERE role = 'provider'
        AND available = true
        AND lat IS NOT NULL
        AND lng IS NOT NULL
    `;
    const params = [];

    if (category && category !== 'Tous') {
      params.push(category);
      query += ` AND category = $${params.length}`;
    }

    const { rows } = await pool.query(query, params);

    // Filtrer par rayon et calculer distances
    const nearby = filterByRadius(rows, parseFloat(lat), parseFloat(lng), parseFloat(radius));

    res.json(
      nearby.map(p => ({
        id:                p.id,
        firstName:         p.first_name,
        lastName:          p.last_name,
        category:          p.category,
        price:             p.price,
        type:              p.provider_type,
        bio:               p.bio,
        available:         p.available,
        rating:            parseFloat(p.rating) || 0,
        reviewCount:       p.review_count,
        completedMissions: p.completed_missions,
        distance:          p.distance,
        location:          { lat: parseFloat(p.lat), lng: parseFloat(p.lng) },
        avatarUrl:         p.avatar_url,
      }))
    );
  } catch (err) {
    next(err);
  }
};

// ── Détail d'un prestataire ───────────────
// GET /api/providers/:id
exports.getById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { lat, lng } = req.query;

    const { rows } = await pool.query(
      `SELECT id, first_name, last_name, category, price,
              provider_type, bio, available, rating,
              review_count, completed_missions, lat, lng, avatar_url
       FROM users WHERE id = $1 AND role = 'provider'`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Prestataire introuvable.' });
    }

    const p = rows[0];
    let distance;
    if (lat && lng && p.lat && p.lng) {
      const { haversineKm } = require('../services/haversine');
      distance = haversineKm(parseFloat(lat), parseFloat(lng), parseFloat(p.lat), parseFloat(p.lng));
    }

    res.json({
      id:                p.id,
      firstName:         p.first_name,
      lastName:          p.last_name,
      category:          p.category,
      price:             p.price,
      type:              p.provider_type,
      bio:               p.bio,
      available:         p.available,
      rating:            parseFloat(p.rating) || 0,
      reviewCount:       p.review_count,
      completedMissions: p.completed_missions,
      distance,
      location:          p.lat ? { lat: parseFloat(p.lat), lng: parseFloat(p.lng) } : null,
      avatarUrl:         p.avatar_url,
    });
  } catch (err) {
    next(err);
  }
};