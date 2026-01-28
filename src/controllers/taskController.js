const {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
} = require('../services/taskService');

const createTaskController = async (req, res, next) => {
  try {
    const task = await createTask(req.body, req.user.id);
    
    res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: { task },
    });
  } catch (error) {
    next(error);
  }
};

const getTasksController = async (req, res, next) => {
  try {
    const tasks = await getTasks(req.user.id, req.user.role);
    
    res.status(200).json({
      success: true,
      message: 'Tasks retrieved successfully',
      data: { tasks },
    });
  } catch (error) {
    next(error);
  }
};

const getTaskByIdController = async (req, res, next) => {
  try {
    const { id } = req.params;
    const task = await getTaskById(id, req.user.id, req.user.role);
    
    res.status(200).json({
      success: true,
      message: 'Task retrieved successfully',
      data: { task },
    });
  } catch (error) {
    next(error);
  }
};

const updateTaskController = async (req, res, next) => {
  try {
    const { id } = req.params;
    const task = await updateTask(id, req.body, req.user.id, req.user.role);
    
    res.status(200).json({
      success: true,
      message: 'Task updated successfully',
      data: { task },
    });
  } catch (error) {
    next(error);
  }
};

const deleteTaskController = async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await deleteTask(id, req.user.id, req.user.role);
    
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
  createTaskController,
  getTasksController,
  getTaskByIdController,
  updateTaskController,
  deleteTaskController,
};
