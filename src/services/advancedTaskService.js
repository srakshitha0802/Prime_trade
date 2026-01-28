const { PrismaClient } = require('@prisma/client');
const { createAuditLog } = require('../utils/auditLogger');
const { createNotification } = require('../utils/notifications');
const prisma = new PrismaClient();

const createAdvancedTask = async (taskData, userId, req = null) => {
  const { title, description, status = 'PENDING', priority = 'MEDIUM', category = 'GENERAL', dueDate, tags } = taskData;

  const task = await prisma.task.create({
    data: {
      title,
      description,
      status,
      priority,
      category,
      dueDate: dueDate ? new Date(dueDate) : null,
      tags: tags || '',
      ownerId: userId,
    },
    include: {
      owner: {
        select: { id: true, email: true, role: true },
      },
    },
  });

  await createAuditLog('CREATE', 'Task', task.id, userId, null, task, req);
  await createNotification(userId, 'Task Created', `Task "${task.title}" has been created successfully.`);

  return task;
};

const getAdvancedTasks = async (userId, userRole, filters = {}) => {
  const {
    status,
    priority,
    category,
    search,
    dueDateFrom,
    dueDateTo,
    page = 1,
    limit = 10,
    sortBy = 'createdAt',
    sortOrder = 'desc'
  } = filters;

  // Convert string parameters to integers
  const pageNum = parseInt(page, 10) || 1;
  const limitNum = parseInt(limit, 10) || 10;

  const where = {};
  
  if (userRole !== 'ADMIN') {
    where.ownerId = userId;
  }

  if (status) where.status = status;
  if (priority) where.priority = priority;
  if (category) where.category = category;
  
  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
      { tags: { contains: search, mode: 'insensitive' } },
    ];
  }

  if (dueDateFrom || dueDateTo) {
    where.dueDate = {};
    if (dueDateFrom) where.dueDate.gte = new Date(dueDateFrom);
    if (dueDateTo) where.dueDate.lte = new Date(dueDateTo);
  }

  const skip = (pageNum - 1) * limitNum;

  const [tasks, total] = await Promise.all([
    prisma.task.findMany({
      where,
      include: {
        owner: {
          select: { id: true, email: true, role: true },
        },
        attachments: {
          select: { id: true, filename: true, originalName: true, size: true },
        },
      },
      orderBy: { [sortBy]: sortOrder },
      skip,
      take: limitNum,
    }),
    prisma.task.count({ where }),
  ]);

  return {
    tasks,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  };
};

const getAdvancedTaskById = async (taskId, userId, userRole) => {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: {
      owner: {
        select: { id: true, email: true, role: true },
      },
      attachments: {
        select: { id: true, filename: true, originalName: true, mimeType: true, size: true, createdAt: true },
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

const updateAdvancedTask = async (taskId, updateData, userId, userRole, req = null) => {
  const existingTask = await prisma.task.findUnique({
    where: { id: taskId },
  });

  if (!existingTask) {
    throw new Error('Task not found');
  }

  if (userRole !== 'ADMIN' && existingTask.ownerId !== userId) {
    throw new Error('Access denied');
  }

  const { dueDate, tags, ...otherData } = updateData;
  
  const processedData = {
    ...otherData,
    dueDate: dueDate ? new Date(dueDate) : dueDate,
    tags: tags || existingTask.tags,
  };

  const updatedTask = await prisma.task.update({
    where: { id: taskId },
    data: processedData,
    include: {
      owner: {
        select: { id: true, email: true, role: true },
      },
      attachments: {
        select: { id: true, filename: true, originalName: true, size: true },
      },
    },
  });

  await createAuditLog('UPDATE', 'Task', taskId, userId, existingTask, updatedTask, req);
  await createNotification(userId, 'Task Updated', `Task "${updatedTask.title}" has been updated.`);

  return updatedTask;
};

const deleteAdvancedTask = async (taskId, userId, userRole, req = null) => {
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

  await createAuditLog('DELETE', 'Task', taskId, userId, existingTask, null, req);
  await createNotification(userId, 'Task Deleted', `Task "${existingTask.title}" has been deleted.`);

  return { message: 'Task deleted successfully' };
};

const addTaskAttachment = async (taskId, fileData, userId, userRole) => {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
  });

  if (!task) {
    throw new Error('Task not found');
  }

  if (userRole !== 'ADMIN' && task.ownerId !== userId) {
    throw new Error('Access denied');
  }

  const attachment = await prisma.attachment.create({
    data: {
      filename: fileData.filename,
      originalName: fileData.originalname,
      mimeType: fileData.mimetype,
      size: fileData.size,
      path: fileData.path,
      taskId,
    },
  });

  await createNotification(userId, 'Attachment Added', `File "${fileData.originalname}" has been added to task "${task.title}".`);

  return attachment;
};

const getTaskAttachments = async (taskId, userId, userRole) => {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
  });

  if (!task) {
    throw new Error('Task not found');
  }

  if (userRole !== 'ADMIN' && task.ownerId !== userId) {
    throw new Error('Access denied');
  }

  return prisma.attachment.findMany({
    where: { taskId },
    orderBy: { createdAt: 'desc' },
  });
};

const deleteTaskAttachment = async (attachmentId, userId, userRole) => {
  const attachment = await prisma.attachment.findUnique({
    where: { id: attachmentId },
    include: { task: true },
  });

  if (!attachment) {
    throw new Error('Attachment not found');
  }

  if (userRole !== 'ADMIN' && attachment.task.ownerId !== userId) {
    throw new Error('Access denied');
  }

  await prisma.attachment.delete({
    where: { id: attachmentId },
  });

  return { message: 'Attachment deleted successfully' };
};

module.exports = {
  createAdvancedTask,
  getAdvancedTasks,
  getAdvancedTaskById,
  updateAdvancedTask,
  deleteAdvancedTask,
  addTaskAttachment,
  getTaskAttachments,
  deleteTaskAttachment,
};
