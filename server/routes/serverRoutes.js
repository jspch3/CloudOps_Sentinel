const express = require('express');
const {
  getServers,
  createServer,
  getServerById,
  updateServer,
  deleteServer,
} = require('../controllers/serverController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

const router = express.Router();

// All server routes require authentication
router.use(protect);

router
  .route('/')
  .get(getServers)
  .post(authorize('ADMIN'), createServer);

router
  .route('/:id')
  .get(getServerById)
  .put(authorize('ADMIN'), updateServer)
  .delete(authorize('ADMIN'), deleteServer);

module.exports = router;
