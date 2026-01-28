const express = require('express');
const {
  createAdvancedTaskController,
  getAdvancedTasksController,
  getAdvancedTaskByIdController,
  updateAdvancedTaskController,
  deleteAdvancedTaskController,
  uploadTaskAttachmentController,
  getTaskAttachmentsController,
  deleteTaskAttachmentController,
} = require('../controllers/advancedTaskController');
const { authenticate, authorize } = require('../middleware/auth');
const validate = require('../middleware/validation');
const { upload } = require('../middleware/upload');
const { userRateLimit } = require('../middleware/rateLimitAdvanced');
const { createAdvancedTaskSchema, updateAdvancedTaskSchema, taskFilterSchema } = require('../validators/advancedTaskValidator');

const router = express.Router();

router.use(authenticate);
router.use(userRateLimit);

router.post('/', validate(createAdvancedTaskSchema), createAdvancedTaskController);
router.get('/', validate(taskFilterSchema), getAdvancedTasksController);
router.get('/:id', getAdvancedTaskByIdController);
router.put('/:id', validate(updateAdvancedTaskSchema), updateAdvancedTaskController);
router.delete('/:id', deleteAdvancedTaskController);

router.post('/:id/attachments', upload.single('file'), uploadTaskAttachmentController);
router.get('/:id/attachments', getTaskAttachmentsController);
router.delete('/attachments/:attachmentId', deleteTaskAttachmentController);

module.exports = router;
