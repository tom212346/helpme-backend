// ─────────────────────────────────────────
// CONTROLLER POST — HelpMe
// Feed, publier, liker
// ─────────────────────────────────────────

const pool = require('../config/db');

// ── Liste des publications (feed) ─────────
// GET /api/posts?category=
exports.getAll = async (req, res, next) => {
  try {
    const { category } = req.query;
    const userId       = req.user.id;

    let query = `
      SELECT
        p.id,
        p.provider_id,
        u.first_name,
        u.last_name,
        u.category        AS provider_category,
        u.rating          AS provider_rating,
        u.lat,
        u.lng,
        p.description,
        p.price,
        p.image_url,
        p.likes_count,
        p.comment_count,
        p.created_at,
        -- Est-ce que l'utilisateur courant a liké ?
        EXISTS (
          SELECT 1 FROM post_likes
          WHERE post_id = p.id AND user_id = $1
        ) AS liked
      FROM posts p
      JOIN users u ON u.id = p.provider_id
      WHERE 1=1
    `;
    const params = [userId];

    if (category && category !== 'Tous') {
      params.push(category);
      query += ` AND u.category = $${params.length}`;
    }

    query += ' ORDER BY p.created_at DESC LIMIT 50';

    const { rows } = await pool.query(query, params);

    res.json(rows.map(p => ({
      id:               p.id,
      providerId:       p.provider_id,
      providerName:     `${p.first_name} ${p.last_name}`,
      providerCategory: p.provider_category,
      providerRating:   parseFloat(p.provider_rating) || 0,
      description:      p.description,
      price:            p.price,
      imageUrl:         p.image_url,
      likes:            p.likes_count,
      commentCount:     p.comment_count,
      liked:            p.liked,
      createdAt:        p.created_at,
    })));
  } catch (err) {
    next(err);
  }
};

// ── Créer une publication ─────────────────
// POST /api/posts
exports.create = async (req, res, next) => {
  try {
    const { description, price, imageUrl } = req.body;
    const providerId = req.user.id;

    const { rows } = await pool.query(
      `INSERT INTO posts (provider_id, description, price, image_url)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [providerId, description, price, imageUrl || null]
    );

    res.status(201).json({
      id:          rows[0].id,
      providerId:  rows[0].provider_id,
      description: rows[0].description,
      price:       rows[0].price,
      imageUrl:    rows[0].image_url,
      likes:       0,
      commentCount: 0,
      createdAt:   rows[0].created_at,
    });
  } catch (err) {
    next(err);
  }
};

// ── Liker / Unliker une publication ───────
// POST /api/posts/:id/like
exports.toggleLike = async (req, res, next) => {
  try {
    const { id }   = req.params;
    const userId   = req.user.id;

    // Vérifier si déjà liké
    const { rows: existing } = await pool.query(
      'SELECT 1 FROM post_likes WHERE post_id = $1 AND user_id = $2',
      [id, userId]
    );

    let liked;
    if (existing.length > 0) {
      // Unliker
      await pool.query(
        'DELETE FROM post_likes WHERE post_id = $1 AND user_id = $2',
        [id, userId]
      );
      await pool.query(
        'UPDATE posts SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = $1',
        [id]
      );
      liked = false;
    } else {
      // Liker
      await pool.query(
        'INSERT INTO post_likes (post_id, user_id) VALUES ($1, $2)',
        [id, userId]
      );
      await pool.query(
        'UPDATE posts SET likes_count = likes_count + 1 WHERE id = $1',
        [id]
      );
      liked = true;
    }

    const { rows } = await pool.query(
      'SELECT likes_count FROM posts WHERE id = $1',
      [id]
    );

    res.json({ liked, count: rows[0]?.likes_count ?? 0 });
  } catch (err) {
    next(err);
  }
};

// ── Supprimer une publication ─────────────
// DELETE /api/posts/:id
exports.remove = async (req, res, next) => {
  try {
    const { id } = req.params;

    const { rows } = await pool.query(
      'SELECT provider_id FROM posts WHERE id = $1',
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: 'Publication introuvable.' });
    }

    if (rows[0].provider_id !== req.user.id) {
      return res.status(403).json({ message: 'Non autorisé.' });
    }

    await pool.query('DELETE FROM posts WHERE id = $1', [id]);
    res.json({ message: 'Publication supprimée.' });
  } catch (err) {
    next(err);
  }
};