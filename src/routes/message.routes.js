// ─────────────────────────────────────────
// ROUTES MESSAGE — HelpMe
// ─────────────────────────────────────────

const router              = require('express').Router();
const ctrl                = require('../controllers/message.controller');
const { protect }         = require('../middlewares/auth');
const { validate, rules } = require('../middlewares/validate');

router.use(protect);

// GET  /api/messages/:conversationId — Messages d'une conversation
router.get('/:conversationId', ctrl.getMessages);

// POST /api/messages/:conversationId — Envoyer un message
router.post('/:conversationId',
  rules.sendMessage,
  validate,
  ctrl.send
);

module.exports = router;