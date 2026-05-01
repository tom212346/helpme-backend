// ─────────────────────────────────────────
// ROUTES CONVERSATION — HelpMe
// ─────────────────────────────────────────

const router      = require('express').Router();
const ctrl        = require('../controllers/conversation.controller');
const { protect } = require('../middlewares/auth');

router.use(protect);

// GET   /api/conversations        — Liste des conversations
router.get('/', ctrl.getAll);

// PATCH /api/conversations/:id/read — Marquer comme lue
router.patch('/:id/read', ctrl.markAsRead);

module.exports = router;