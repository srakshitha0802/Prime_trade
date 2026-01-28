const { PrismaClient } = require('@prisma/client');
const { generateToken, verifyToken } = require('./jwt');
const prisma = new PrismaClient();

const generateRefreshToken = async (userId) => {
  const token = generateToken({ userId, type: 'refresh' }, '30d');
  
  await prisma.refreshToken.create({
    data: {
      token,
      userId,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
    },
  });

  return token;
};

const verifyRefreshToken = async (token) => {
  try {
    const decoded = verifyToken(token);
    
    if (decoded.type !== 'refresh') {
      throw new Error('Invalid refresh token');
    }

    const storedToken = await prisma.refreshToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!storedToken || storedToken.expiresAt < new Date()) {
      throw new Error('Refresh token expired or invalid');
    }

    return storedToken.user;
  } catch (error) {
    throw new Error('Invalid refresh token');
  }
};

const revokeRefreshToken = async (token) => {
  try {
    await prisma.refreshToken.delete({
      where: { token },
    });
  } catch (error) {
    console.error('Failed to revoke refresh token:', error);
  }
};

const revokeAllUserRefreshTokens = async (userId) => {
  try {
    await prisma.refreshToken.deleteMany({
      where: { userId },
    });
  } catch (error) {
    console.error('Failed to revoke all refresh tokens:', error);
  }
};

const cleanupExpiredTokens = async () => {
  try {
    await prisma.refreshToken.deleteMany({
      where: {
        expiresAt: {
          lt: new Date(),
        },
      },
    });
  } catch (error) {
    console.error('Failed to cleanup expired tokens:', error);
  }
};

module.exports = {
  generateRefreshToken,
  verifyRefreshToken,
  revokeRefreshToken,
  revokeAllUserRefreshTokens,
  cleanupExpiredTokens,
};
