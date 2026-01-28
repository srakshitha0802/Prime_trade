const express = require('express');
const {
  advancedRegisterController,
  advancedLoginController,
  refreshTokenController,
  logoutController,
  logoutAllController,
  requestPasswordResetController,
  resetPasswordController,
  verifyEmailController,
  changePasswordController,
} = require('../controllers/advancedAuthController');
const { authenticate } = require('../middleware/auth');
const validate = require('../middleware/validation');
const { authRateLimit, passwordResetRateLimit } = require('../middleware/rateLimitAdvanced');
const { registerSchema, loginSchema } = require('../validators/authValidator');
const { z } = require('zod');

const router = express.Router();

const passwordResetSchema = z.object({
  email: z.string().email('Invalid email format'),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1, 'Token is required'),
  newPassword: z.string().min(6, 'Password must be at least 6 characters'),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});

const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

router.post('/register', authRateLimit, validate(registerSchema), advancedRegisterController);
router.post('/login', authRateLimit, validate(loginSchema), advancedLoginController);
router.post('/refresh-token', validate(refreshTokenSchema), refreshTokenController);
router.post('/logout', authenticate, logoutController);
router.post('/logout-all', authenticate, logoutAllController);

router.post('/request-password-reset', passwordResetRateLimit, validate(passwordResetSchema), requestPasswordResetController);
router.post('/reset-password', validate(resetPasswordSchema), resetPasswordController);
router.post('/verify-email', validate(resetPasswordSchema), verifyEmailController);

router.post('/change-password', authenticate, validate(changePasswordSchema), changePasswordController);

module.exports = router;
