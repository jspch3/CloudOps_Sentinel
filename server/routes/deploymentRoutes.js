const express = require('express');
const {
  getDeployments,
  createDeployment,
  getDeploymentById,
} = require('../controllers/deploymentController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.route('/').get(getDeployments).post(createDeployment);
router.route('/:id').get(getDeploymentById);

module.exports = router;
