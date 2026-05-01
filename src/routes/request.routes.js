// ─────────────────────────────────────────
// ROUTES REQUEST — HelpMe
// ─────────────────────────────────────────

const router               = require('express').Router();
const ctrl                 = require('../controllers/request.controller');
const { protect, requireRole } = require('../middlewares/auth');
const { validate, rules }  = require('../middlewares/validate');

router.use(protect);

// POST /api/requests              — Créer une demande (client)
router.post('/',
  requireRole('client'),
  rules.createRequest,
  validate,
  ctrl.create
);

// GET /api/requests/my-missions   — Missions du prestataire
router.get('/my-missions',
  requireRole('provider'),
  ctrl.getMyMissions
);

// GET /api/requests/my-requests   — Demandes du client
router.get('/my-requests',
  requireRole('client'),
  ctrl.getMyRequests
);

// PATCH /api/requests/:id/accept  — Accepter (prestataire)
router.patch('/:id/accept',
  requireRole('provider'),
  ctrl.accept
);

// PATCH /api/requests/:id/refuse  — Refuser (prestataire)
router.patch('/:id/refuse',
  requireRole('provider'),
  ctrl.refuse
);

// PATCH /api/requests/:id/complete — Compléter (client)
router.patch('/:id/complete',
  requireRole('client'),
  ctrl.complete
);

module.exports = router;