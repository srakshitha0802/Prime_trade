const { register, login } = require('../services/authService');

const registerController = async (req, res, next) => {
  try {
    const { user, token } = await register(req.body);
    
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: { user, token },
    });
  } catch (error) {
    next(error);
  }
};

const loginController = async (req, res, next) => {
  try {
    const { user, token } = await login(req.body);
    
    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: { user, token },
    });
  } catch (error) {
    next(error);
  }
};

const getProfileController = async (req, res, next) => {
  try {
    res.status(200).json({
      success: true,
      message: 'Profile retrieved successfully',
      data: { user: req.user },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  registerController,
  loginController,
  getProfileController,
};
