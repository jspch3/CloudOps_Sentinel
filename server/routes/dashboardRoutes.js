const express = require('express');
const {
  getDashboardStats,
  getDashboardMetrics,
  getDashboardCosts,
  triggerMonitoringTick,
} = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.get('/stats', getDashboardStats);
router.get('/metrics', getDashboardMetrics);
router.get('/costs', getDashboardCosts);
router.post('/simulate-tick', triggerMonitoringTick);

module.exports = router;
