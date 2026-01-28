const { PrismaClient } = require('@prisma/client');
const { hashPassword, comparePassword } = require('../utils/bcrypt');
const { generateToken, generatePasswordResetToken, generateEmailVerificationToken } = require('../utils/jwt');
const { generateRefreshToken, verifyRefreshToken, revokeAllUserRefreshTokens } = require('../utils/refreshToken');
const { createAuditLog } = require('../utils/auditLogger');
const { createNotification } = require('../utils/notifications');
const prisma = new PrismaClient();

const advancedRegister = async (userData, req = null) => {
  const { email, password, role = 'USER' } = userData;
  
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new Error('User already exists');
  }

  const hashedPassword = await hashPassword(password);
  const emailVerificationToken = generateEmailVerificationToken(email);

  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      role,
      emailVerificationToken,
    },
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
      isEmailVerified: true,
      createdAt: true,
    },
  });

  const accessToken = generateToken({ userId: user.id, email: user.email, role: user.role });
  const refreshToken = await generateRefreshToken(user.id);

  await createAuditLog('REGISTER', 'User', user.id, user.id, null, user, req);
  await createNotification(user.id, 'Welcome!', 'Your account has been created successfully.');

  return { user, accessToken, refreshToken };
};

const advancedLogin = async (loginData, req = null) => {
  const { email, password } = loginData;

  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user || !user.isActive) {
    throw new Error('Invalid credentials');
  }

  const isPasswordValid = await comparePassword(password, user.password);

  if (!isPasswordValid) {
    throw new Error('Invalid credentials');
  }

  const accessToken = generateToken({ userId: user.id, email: user.email, role: user.role });
  const refreshToken = await generateRefreshToken(user.id);

  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  await createAuditLog('LOGIN', 'User', user.id, user.id, null, { lastLoginAt: new Date() }, req);

  return {
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      isEmailVerified: user.isEmailVerified,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
    },
    accessToken,
    refreshToken,
  };
};

const refreshToken = async (refreshTokenString, req = null) => {
  const user = await verifyRefreshToken(refreshTokenString);
  
  const accessToken = generateToken({ userId: user.id, email: user.email, role: user.role });
  
  await createAuditLog('REFRESH_TOKEN', 'User', user.id, user.id, null, { tokenRefreshed: true }, req);

  return { accessToken };
};

const logout = async (refreshTokenString, userId, req = null) => {
  if (refreshTokenString) {
    const { revokeRefreshToken } = require('../utils/refreshToken');
    await revokeRefreshToken(refreshTokenString);
  }

  await createAuditLog('LOGOUT', 'User', userId, userId, null, { loggedOut: true }, req);

  return { message: 'Logged out successfully' };
};

const logoutAll = async (userId, req = null) => {
  await revokeAllUserRefreshTokens(userId);
  
  await createAuditLog('LOGOUT_ALL', 'User', userId, userId, null, { loggedOutAll: true }, req);

  return { message: 'Logged out from all devices successfully' };
};

const requestPasswordReset = async (email, req = null) => {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    return { message: 'If an account with that email exists, a password reset link has been sent.' };
  }

  const resetToken = generatePasswordResetToken(email);
  const resetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordResetToken: resetToken,
      passwordResetExpires: resetExpires,
    },
  });

  await createAuditLog('PASSWORD_RESET_REQUEST', 'User', user.id, user.id, null, { resetRequested: true }, req);
  await createNotification(user.id, 'Password Reset', 'A password reset link has been sent to your email.');

  return { 
    message: 'If an account with that email exists, a password reset link has been sent.',
    resetToken // In production, this would be sent via email
  };
};

const resetPassword = async (token, newPassword, req = null) => {
  const { verifyToken } = require('../utils/jwt');
  
  try {
    const decoded = verifyToken(token);
    
    if (decoded.type !== 'password_reset') {
      throw new Error('Invalid reset token');
    }

    const user = await prisma.user.findUnique({
      where: { email: decoded.email },
    });

    if (!user || !user.passwordResetToken || user.passwordResetExpires < new Date()) {
      throw new Error('Invalid or expired reset token');
    }

    const hashedPassword = await hashPassword(newPassword);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        passwordResetToken: null,
        passwordResetExpires: null,
      },
    });

    await revokeAllUserRefreshTokens(user.id);
    await createAuditLog('PASSWORD_RESET', 'User', user.id, user.id, null, { passwordReset: true }, req);
    await createNotification(user.id, 'Password Reset', 'Your password has been reset successfully.');

    return { message: 'Password reset successfully' };
  } catch (error) {
    throw new Error('Invalid or expired reset token');
  }
};

const verifyEmail = async (token, req = null) => {
  const { verifyToken } = require('../utils/jwt');
  
  try {
    const decoded = verifyToken(token);
    
    if (decoded.type !== 'email_verification') {
      throw new Error('Invalid verification token');
    }

    const user = await prisma.user.findUnique({
      where: { email: decoded.email },
    });

    if (!user || user.isEmailVerified) {
      throw new Error('Invalid verification token');
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        isEmailVerified: true,
        emailVerificationToken: null,
      },
    });

    await createAuditLog('EMAIL_VERIFIED', 'User', user.id, user.id, null, { emailVerified: true }, req);
    await createNotification(user.id, 'Email Verified', 'Your email has been verified successfully.');

    return { message: 'Email verified successfully' };
  } catch (error) {
    throw new Error('Invalid or expired verification token');
  }
};

const changePassword = async (userId, currentPassword, newPassword, req = null) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new Error('User not found');
  }

  const isCurrentPasswordValid = await comparePassword(currentPassword, user.password);

  if (!isCurrentPasswordValid) {
    throw new Error('Current password is incorrect');
  }

  const hashedNewPassword = await hashPassword(newPassword);

  await prisma.user.update({
    where: { id: userId },
    data: { password: hashedNewPassword },
  });

  await revokeAllUserRefreshTokens(userId);
  await createAuditLog('PASSWORD_CHANGED', 'User', userId, userId, null, { passwordChanged: true }, req);
  await createNotification(userId, 'Password Changed', 'Your password has been changed successfully.');

  return { message: 'Password changed successfully' };
};

module.exports = {
  advancedRegister,
  advancedLogin,
  refreshToken,
  logout,
  logoutAll,
  requestPasswordReset,
  resetPassword,
  verifyEmail,
  changePassword,
};
