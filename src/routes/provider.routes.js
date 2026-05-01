// ─────────────────────────────────────────
// ROUTES PROVIDER — HelpMe
// ─────────────────────────────────────────

const router      = require('express').Router();
const ctrl        = require('../controllers/provider.controller');
const { protect } = require('../middlewares/auth');

router.use(protect);

// GET /api/providers/nearby?lat=&lng=&radius=&category=
router.get('/nearby', ctrl.getNearby);

// GET /api/providers/:id?lat=&lng=
router.get('/:id', ctrl.getById);

module.exports = router;