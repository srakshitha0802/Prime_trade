const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const createAuditLog = async (action, entity, entityId, userId, oldValues = null, newValues = null, req = null) => {
  try {
    await prisma.auditLog.create({
      data: {
        action,
        entity,
        entityId,
        oldValues: oldValues ? JSON.stringify(oldValues) : null,
        newValues: newValues ? JSON.stringify(newValues) : null,
        userId,
        ipAddress: req?.ip || null,
        userAgent: req?.get('User-Agent') || null,
      },
    });
  } catch (error) {
    console.error('Failed to create audit log:', error);
  }
};

module.exports = { createAuditLog };
