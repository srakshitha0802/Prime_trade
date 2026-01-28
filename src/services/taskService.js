const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const createTask = async (taskData, userId) => {
  const { title, description, status = 'PENDING' } = taskData;

  return prisma.task.create({
    data: {
      title,
      description,
      status,
      ownerId: userId,
    },
    include: {
      owner: {
        select: { id: true, email: true, role: true },
      },
    },
  });
};

const getTasks = async (userId, userRole) => {
  if (userRole === 'ADMIN') {
    return prisma.task.findMany({
      include: {
        owner: {
          select: { id: true, email: true, role: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  return prisma.task.findMany({
    where: { ownerId: userId },
    include: {
      owner: {
        select: { id: true, email: true, role: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
};

const getTaskById = async (taskId, userId, userRole) => {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      owner: {
        select: { id: true, email: true, role: true },
      },
    },
  });

  if (!task) {
    throw new Error('Task not found');
  }

  if (userRole !== 'ADMIN' && task.ownerId !== userId) {
    throw new Error('Access denied');
  }

  return task;
};

const updateTask = async (taskId, updateData, userId, userRole) => {
  const existingTask = await prisma.task.findUnique({
    where: { id: taskId },
  });

  if (!existingTask) {
    throw new Error('Task not found');
  }

  if (userRole !== 'ADMIN' && existingTask.ownerId !== userId) {
    throw new Error('Access denied');
  }

  return prisma.task.update({
    where: { id: taskId },
    data: updateData,
    include: {
      owner: {
        select: { id: true, email: true, role: true },
      },
    },
  });
};

const deleteTask = async (taskId, userId, userRole) => {
  const existingTask = await prisma.task.findUnique({
    where: { id: taskId },
  });

  if (!existingTask) {
    throw new Error('Task not found');
  }

  if (userRole !== 'ADMIN' && existingTask.ownerId !== userId) {
    throw new Error('Access denied');
  }

  await prisma.task.delete({
    where: { id: taskId },
  });

  return { message: 'Task deleted successfully' };
};

module.exports = {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
};
