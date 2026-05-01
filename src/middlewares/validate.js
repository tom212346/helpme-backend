// ─────────────────────────────────────────
// MIDDLEWARE VALIDATION — HelpMe
// ─────────────────────────────────────────

const { validationResult } = require('express-validator');

// ── Vérifie les résultats de validation ───
exports.validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      message: errors.array()[0].msg,
      errors:  errors.array(),
    });
  }
  next();
};

// ── Règles réutilisables ──────────────────
const { body } = require('express-validator');

exports.rules = {

  // Auth
  signupClient: [
    body('firstName').trim().notEmpty().withMessage('Le prénom est requis.'),
    body('lastName').trim().notEmpty().withMessage('Le nom est requis.'),
    body('phone').trim().notEmpty().withMessage('Le téléphone est requis.'),
    body('email').isEmail().withMessage('Email invalide.').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Minimum 6 caractères.'),
  ],

  signupProvider: [
    body('firstName').trim().notEmpty().withMessage('Le prénom est requis.'),
    body('lastName').trim().notEmpty().withMessage('Le nom est requis.'),
    body('age').isInt({ min: 18, max: 80 }).withMessage('Âge invalide (18-80).'),
    body('phone').trim().notEmpty().withMessage('Le téléphone est requis.'),
    body('email').isEmail().withMessage('Email invalide.').normalizeEmail(),
    body('password').isLength({ min: 6 }).withMessage('Minimum 6 caractères.'),
    body('category').notEmpty().withMessage('La catégorie est requise.'),
    body('price').isInt({ min: 1 }).withMessage('Prix invalide.'),
    body('type').isIn(['professional', 'self-taught']).withMessage('Type invalide.'),
  ],

  login: [
    body('email').isEmail().withMessage('Email invalide.').normalizeEmail(),
    body('password').notEmpty().withMessage('Le mot de passe est requis.'),
  ],

  // Demande
  createRequest: [
    body('providerId').isUUID().withMessage('Prestataire invalide.'),
    body('description').trim().isLength({ min: 10, max: 300 })
      .withMessage('Description requise (10-300 caractères).'),
    body('isEmergency').optional().isBoolean(),
  ],

  // Avis
  createReview: [
    body('providerId').isUUID().withMessage('Prestataire invalide.'),
    body('requestId').isUUID().withMessage('Demande invalide.'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Note entre 1 et 5.'),
    body('comment').optional().isLength({ max: 500 }),
  ],

  // Message
  sendMessage: [
    body('text').trim().isLength({ min: 1, max: 500 })
      .withMessage('Message requis (max 500 caractères).'),
  ],

  // Post
  createPost: [
    body('description').trim().isLength({ min: 10, max: 300 })
      .withMessage('Description requise (10-300 caractères).'),
    body('price').isInt({ min: 1 }).withMessage('Prix invalide.'),
  ],
};