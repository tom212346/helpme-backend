// ─────────────────────────────────────────
// ROUTES AUTH — HelpMe
// ─────────────────────────────────────────

const router = require('express').Router();
const ctrl   = require('../controllers/auth.controller');
const auth   = require('../middlewares/auth');
const { body } = require('express-validator');

// POST /api/auth/login — Connexion
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
], ctrl.login);

// POST /api/auth/signup/client — Inscription client
router.post('/signup/client', [
  body('firstName').notEmpty().trim(),
  body('lastName').notEmpty().trim(),
  body('phone').isMobilePhone('any').trim(),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
], ctrl.signupClient);

// POST /api/auth/signup/provider — Inscription prestataire
router.post('/signup/provider', [
  body('firstName').notEmpty().trim(),
  body('lastName').notEmpty().trim(),
  body('age').notEmpty().trim(),
  body('phone').isMobilePhone('any').trim(),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('category').notEmpty().trim(),
  body('price').notEmpty().trim(),
  body('type').notEmpty().trim(),
], ctrl.signupProvider);

// GET /api/auth/me — Profil courant
router.get('/me', auth.protect, ctrl.me);

module.exports = router;