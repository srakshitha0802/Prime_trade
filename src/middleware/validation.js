const { ZodError } = require('zod');

const validate = (schema) => {
  return (req, res, next) => {
    try {
      if (req.body && Object.keys(req.body).length > 0) {
        schema.parse(req.body);
      }
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: error.errors.map(err => ({
            field: err.path.join('.'),
            message: err.message,
          })),
        });
      }
      next(error);
    }
  };
};

module.exports = validate;
