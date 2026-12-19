const express = require('express');
const { getLogs, createLog } = require('../controllers/logController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.route('/').get(getLogs).post(createLog);

module.exports = router;
