// ─────────────────────────────────────────
// ROUTES USER — HelpMe
// ─────────────────────────────────────────

const router           = require('express').Router();
const ctrl             = require('../controllers/user.controller');
const { protect, requireRole } = require('../middlewares/auth');

// Toutes les routes sont protégées
router.use(protect);

// GET  /api/users/:id          — Profil public
router.get('/:id', ctrl.getPublicProfile);

// PATCH /api/users/me/profile  — Modifier son profil
router.patch('/me/profile', ctrl.updateProfile);

// PATCH /api/users/me/location — Mettre à jour sa position GPS
router.patch('/me/location', ctrl.updateLocation);

// PATCH /api/users/me/availability — Toggle disponibilité (prestataire)
router.patch('/me/availability',
  requireRole('provider'),
  ctrl.updateAvailability
);

module.exports = router;