const express = require('express');
const {
  getIncidents,
  getActiveAlerts,
  createIncident,
  updateIncident,
  deleteIncident,
} = require('../controllers/incidentController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect);

router.get('/alerts', getActiveAlerts);
router.route('/').get(getIncidents).post(createIncident);
router
  .route('/:id')
  .put(updateIncident)
  .delete(authorize('ADMIN'), deleteIncident);

module.exports = router;
