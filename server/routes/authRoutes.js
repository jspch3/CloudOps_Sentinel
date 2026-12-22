const express = require('express');
const {
  register,
  login,
  getMe,
  getUsers,
  updateUserRole,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { createRateLimiter } = require('../middleware/rateLimitMiddleware');

const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: Number(process.env.AUTH_RATE_LIMIT_MAX) || 25,
  message: 'Too many authentication attempts. Please try again in a few minutes.',
});

const router = express.Router();

router.post('/register', authRateLimiter, register);
router.post('/login', authRateLimiter, login);
router.get('/me', protect, getMe);
router.get('/users', protect, getUsers);
router.put('/users/:id/role', protect, authorize('ADMIN'), updateUserRole);

module.exports = router;
