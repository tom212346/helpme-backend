// ─────────────────────────────────────────
// ROUTES POST — HelpMe
// ─────────────────────────────────────────

const router               = require('express').Router();
const ctrl                 = require('../controllers/post.controller');
const { protect, requireRole } = require('../middlewares/auth');
const { validate, rules }  = require('../middlewares/validate');

router.use(protect);

// GET  /api/posts?category=    — Feed de publications
router.get('/', ctrl.getAll);

// POST /api/posts              — Créer une publication (prestataire)
router.post('/',
  requireRole('provider'),
  rules.createPost,
  validate,
  ctrl.create
);

// POST /api/posts/:id/like     — Liker / unliker
router.post('/:id/like', ctrl.toggleLike);

// DELETE /api/posts/:id        — Supprimer sa publication
router.delete('/:id',
  requireRole('provider'),
  ctrl.remove
);

module.exports = router;