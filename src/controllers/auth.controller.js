// ─────────────────────────────────────────
// CONTROLLER AUTH — HelpMe
// login, signupClient, signupProvider
// ─────────────────────────────────────────

const bcrypt            = require('bcryptjs');
const pool              = require('../config/db');
const { generateToken } = require('../middlewares/auth');

// ── Inscription client ────────────────────
exports.signupClient = async (req, res, next) => {
  try {
    const { firstName, lastName, phone, email, password } = req.body;

    const hash = await bcrypt.hash(password, 12);

    const { rows } = await pool.query(
      `INSERT INTO users
         (role, first_name, last_name, phone, email, password_hash)
       VALUES ('client', $1, $2, $3, $4, $5)
       RETURNING id, role, first_name, last_name, email`,
      [firstName, lastName, phone, email, hash]
    );

    const user  = rows[0];
    const token = generateToken(user);

    res.status(201).json({
      token,
      user: {
        id:        user.id,
        role:      user.role,
        firstName: user.first_name,
        lastName:  user.last_name,
        email:     user.email,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── Inscription prestataire ───────────────
exports.signupProvider = async (req, res, next) => {
  try {
    const {
      firstName, lastName, age, phone, email, password,
      category, price, type,
    } = req.body;

    const hash = await bcrypt.hash(password, 12);

    const { rows } = await pool.query(
      `INSERT INTO users
         (role, first_name, last_name, phone, email, password_hash,
          category, price, provider_type, available)
       VALUES ('provider', $1, $2, $3, $4, $5, $6, $7, $8, true)
       RETURNING id, role, first_name, last_name, email, category, price, provider_type`,
      [firstName, lastName, phone, email, hash, category, price, type]
    );

    const user  = rows[0];
    const token = generateToken(user);

    res.status(201).json({
      token,
      user: {
        id:        user.id,
        role:      user.role,
        firstName: user.first_name,
        lastName:  user.last_name,
        email:     user.email,
        category:  user.category,
        price:     user.price,
        type:      user.provider_type,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── Connexion ─────────────────────────────
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const { rows } = await pool.query(
      `SELECT id, role, first_name, last_name, email, password_hash,
              category, price, provider_type, available, rating, review_count
       FROM users WHERE email = $1`,
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Email ou mot de passe incorrect.' });
    }

    const user  = rows[0];
    const valid = await bcrypt.compare(password, user.password_hash);

    if (!valid) {
      return res.status(401).json({ message: 'Email ou mot de passe incorrect.' });
    }

    const token = generateToken(user);

    res.json({
      token,
      user: {
        id:        user.id,
        role:      user.role,
        firstName: user.first_name,
        lastName:  user.last_name,
        email:     user.email,
        category:  user.category,
        price:     user.price,
        type:      user.provider_type,
        available: user.available,
        rating:    user.rating,
        reviewCount: user.review_count,
      },
    });
  } catch (err) {
    next(err);
  }
};

// ── Profil courant ────────────────────────
exports.me = async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT id, role, first_name, last_name, email, phone,
              category, price, provider_type, bio, available,
              rating, review_count, completed_missions,
              lat, lng, avatar_url, created_at
       FROM users WHERE id = $1`,
      [req.user.id]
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
      email:             u.email,
      phone:             u.phone,
      category:          u.category,
      price:             u.price,
      type:              u.provider_type,
      bio:               u.bio,
      available:         u.available,
      rating:            u.rating,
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