const {
  createAdvancedTask,
  getAdvancedTasks,
  getAdvancedTaskById,
  updateAdvancedTask,
  deleteAdvancedTask,
  addTaskAttachment,
  getTaskAttachments,
  deleteTaskAttachment,
} = require('../services/advancedTaskService');
const { emitTaskUpdate } = require('../utils/websocket');

const createAdvancedTaskController = async (req, res, next) => {
  try {
    const task = await createAdvancedTask(req.body, req.user.id, req);
    
    emitTaskUpdate(req.user.id, task, 'created');
    
    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: { task },
    });
  } catch (error) {
    next(error);
  }
};

const getAdvancedTasksController = async (req, res, next) => {
  try {
    const result = await getAdvancedTasks(req.user.id, req.user.role, req.query);
    
    res.status(200).json({
      success: true,
      message: 'Tasks retrieved successfully',
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

const getAdvancedTaskByIdController = async (req, res, next) => {
  try {
    const { id } = req.params;
    const task = await getAdvancedTaskById(id, req.user.id, req.user.role);
    
    res.status(200).json({
      success: true,
      message: 'Task retrieved successfully',
      data: { task },
    });
  } catch (error) {
    next(error);
  }
};

const updateAdvancedTaskController = async (req, res, next) => {
  try {
    const { id } = req.params;
    const task = await updateAdvancedTask(id, req.body, req.user.id, req.user.role, req);
    
    emitTaskUpdate(req.user.id, task, 'updated');
    
    res.status(200).json({
      success: true,
      message: 'Task updated successfully',
      data: { task },
    });
  } catch (error) {
    next(error);
  }
};

const deleteAdvancedTaskController = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await deleteAdvancedTask(id, req.user.id, req.user.role, req);
    
    emitTaskUpdate(req.user.id, { id }, 'deleted');
    
    res.status(200).json({
      success: true,
      message: result.message,
      data: null,
    });
  } catch (error) {
    next(error);
  }
};

const uploadTaskAttachmentController = async (req, res, next) => {
  try {
    const { id } = req.params;
    
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded',
      });
    }

    const attachment = await addTaskAttachment(id, req.file, req.user.id, req.user.role);
    
    res.status(201).json({
      success: true,
      message: 'Attachment uploaded successfully',
      data: { attachment },
    });
  } catch (error) {
    next(error);
  }
};

const getTaskAttachmentsController = async (req, res, next) => {
  try {
    const { id } = req.params;
    const attachments = await getTaskAttachments(id, req.user.id, req.user.role);
    
    res.status(200).json({
      success: true,
      message: 'Attachments retrieved successfully',
      data: { attachments },
    });
  } catch (error) {
    next(error);
  }
};

const deleteTaskAttachmentController = async (req, res, next) => {
  try {
    const { attachmentId } = req.params;
    const result = await deleteTaskAttachment(attachmentId, req.user.id, req.user.role);
    
    res.status(200).json({
      success: true,
      message: result.message,
      data: null,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createAdvancedTaskController,
  getAdvancedTasksController,
  getAdvancedTaskByIdController,
  updateAdvancedTaskController,
  deleteAdvancedTaskController,
  uploadTaskAttachmentController,
  getTaskAttachmentsController,
  deleteTaskAttachmentController,
};
