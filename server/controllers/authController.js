const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Log = require('../models/Log');
const { AppError } = require('../middleware/errorMiddleware');

const signToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new AppError('JWT_SECRET is not configured on the server.', 500);
  }
  return jwt.sign(
    { id: user._id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
  );
};

/**
 * POST /api/auth/register
 * Registers a new ENGINEER account (self-registration never grants ADMIN
 * to prevent privilege escalation).
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, jobTitle } = req.body;

    if (!name || !email || !password) {
      return next(new AppError('Name, email, and password are required.', 400));
    }

    if (String(password).length < 6) {
      return next(new AppError('Password must be at least 6 characters long.', 400));
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return next(new AppError('An account with this email already exists.', 409));
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password,
      role: 'ENGINEER',
      jobTitle: jobTitle ? String(jobTitle).trim() : 'DevOps Engineer',
    });

    const token = signToken(user);

    await Log.create({
      serverName: 'Auth Service',
      appName: 'sentinel-auth',
      level: 'INFO',
      source: 'System',
      message: `New user registered: ${user.email} (${user.role}).`,
      isSimulated: false,
    });

    res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      token,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/auth/login
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return next(new AppError('Email and password are required.', 400));
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    // Explicitly select password because the schema hides it by default
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return next(new AppError('Invalid email or password.', 401));
    }

    if (!user.isActive) {
      return next(new AppError('Your account has been deactivated. Contact an administrator.', 403));
    }

    const token = signToken(user);

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/auth/me
 */
const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
};

/**
 * GET /api/auth/users
 * Lists users for incident assignment dropdowns and Admin management.
 */
const getUsers = async (req, res, next) => {
  try {
    const users = await User.find().select('-password').sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/auth/users/:id/role  (ADMIN only)
 */
const updateUserRole = async (req, res, next) => {
  try {
    const { role, isActive } = req.body;
    const user = await User.findById(req.params.id);

    if (!user) {
      return next(new AppError('User not found.', 404));
    }

    // Prevent an admin from accidentally locking themselves out
    if (String(user._id) === String(req.user._id) && (isActive === false || (role && role !== 'ADMIN'))) {
      return next(new AppError('You cannot remove your own ADMIN access or deactivate yourself.', 400));
    }

    if (role) {
      if (!['ADMIN', 'ENGINEER'].includes(role)) {
        return next(new AppError('Role must be ADMIN or ENGINEER.', 400));
      }
      user.role = role;
    }

    if (typeof isActive === 'boolean') {
      user.isActive = isActive;
    }

    await user.save();

    res.status(200).json({
      success: true,
      message: 'User updated successfully.',
      data: user.toJSON(),
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getMe,
  getUsers,
  updateUserRole,
};
