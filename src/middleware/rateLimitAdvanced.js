const rateLimit = require('express-rate-limit');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const createRateLimit = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      success: false,
      message: message || 'Too many requests, please try again later.',
    },
    standardHeaders: true,
    legacyHeaders: false,
  });
};

const userRateLimit = async (req, res, next) => {
  if (!req.user) {
    return next();
  }

  try {
    const userLimits = {
      USER: { windowMs: 15 * 60 * 1000, max: 100 }, // 100 requests per 15 minutes
      ADMIN: { windowMs: 15 * 60 * 1000, max: 500 }, // 500 requests per 15 minutes
    };

    const limits = userLimits[req.user.role] || userLimits.USER;
    
    const limiter = createRateLimit(
      limits.windowMs,
      limits.max,
      `Rate limit exceeded for ${req.user.role}. Maximum ${limits.max} requests per ${limits.windowMs / 60000} minutes.`
    );

    limiter(req, res, next);
  } catch (error) {
    next(error);
  }
};

const authRateLimit = createRateLimit(
  15 * 60 * 1000, // 15 minutes
  5, // 5 attempts
  'Too many authentication attempts, please try again later.'
);

const passwordResetRateLimit = createRateLimit(
  60 * 60 * 1000, // 1 hour
  3, // 3 attempts
  'Too many password reset attempts, please try again later.'
);

module.exports = {
  createRateLimit,
  userRateLimit,
  authRateLimit,
  passwordResetRateLimit,
};
