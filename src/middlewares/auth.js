// ─────────────────────────────────────────
// MIDDLEWARE AUTH — HelpMe
// Vérifie le token JWT sur les routes protégées
// ─────────────────────────────────────────

const jwt  = require('jsonwebtoken');
const pool = require('../config/db');

// ── Vérification JWT ──────────────────────
exports.protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization;

    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Authentification requise.' });
    }

    const token = header.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Vérifier que l'utilisateur existe toujours
    const { rows } = await pool.query(
      'SELECT id, role, first_name, last_name, email FROM users WHERE id = $1',
      [decoded.id]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: 'Utilisateur introuvable.' });
    }

    req.user = rows[0];
    next();
  } catch (err) {
    next(err);
  }
};

// ── Vérification de rôle ──────────────────
exports.requireRole = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return res.status(403).json({
        message: 'Accès refusé — rôle insuffisant.',
      });
    }
    next();
  };
};

// ── Génération token JWT ──────────────────
exports.generateToken = (user) => {
  return jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
};