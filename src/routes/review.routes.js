// ─────────────────────────────────────────
// ROUTES REVIEW — HelpMe
// ─────────────────────────────────────────

const router               = require('express').Router();
const ctrl                 = require('../controllers/review.controller');
const { protect, requireRole } = require('../middlewares/auth');
const { validate, rules }  = require('../middlewares/validate');

router.use(protect);

// POST /api/reviews              — Créer un avis (client)
router.post('/',
  requireRole('client'),
  rules.createReview,
  validate,
  ctrl.create
);

// GET  /api/reviews/:providerId  — Avis d'un prestataire
router.get('/:providerId', ctrl.getByProvider);

module.exports = router;