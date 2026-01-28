const {
  advancedRegister,
  advancedLogin,
  refreshToken,
  logout,
  logoutAll,
  requestPasswordReset,
  resetPassword,
  verifyEmail,
  changePassword,
} = require('../services/advancedAuthService');

const advancedRegisterController = async (req, res, next) => {
  try {
    const { user, accessToken, refreshToken } = await advancedRegister(req.body, req);
    
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: { user, accessToken, refreshToken },
    });
  } catch (error) {
    next(error);
  }
};

const advancedLoginController = async (req, res, next) => {
  try {
    const { user, accessToken, refreshToken } = await advancedLogin(req.body, req);
    
    res.status(200).json({
      success: true,
      message: 'Login successful',
      data: { user, accessToken, refreshToken },
    });
  } catch (error) {
    next(error);
  }
};

const refreshTokenController = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    const { accessToken } = await refreshToken(refreshToken, req);
    
    res.status(200).json({
      success: true,
      message: 'Token refreshed successfully',
      data: { accessToken },
    });
  } catch (error) {
    next(error);
  }
};

const logoutController = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    const result = await logout(refreshToken, req.user.id, req);
    
    res.status(200).json({
      success: true,
      message: result.message,
      data: null,
    });
  } catch (error) {
    next(error);
  }
};

const logoutAllController = async (req, res, next) => {
  try {
    const result = await logoutAll(req.user.id, req);
    
    res.status(200).json({
      success: true,
      message: result.message,
      data: null,
    });
  } catch (error) {
    next(error);
  }
};

const requestPasswordResetController = async (req, res, next) => {
  try {
    const result = await requestPasswordReset(req.body.email, req);
    
    res.status(200).json({
      success: true,
      message: result.message,
      data: result.resetToken ? { resetToken: result.resetToken } : null,
    });
  } catch (error) {
    next(error);
  }
};

const resetPasswordController = async (req, res, next) => {
  try {
    const { token, newPassword } = req.body;
    const result = await resetPassword(token, newPassword, req);
    
    res.status(200).json({
      success: true,
      message: result.message,
      data: null,
    });
  } catch (error) {
    next(error);
  }
};

const verifyEmailController = async (req, res, next) => {
  try {
    const { token } = req.body;
    const result = await verifyEmail(token, req);
    
    res.status(200).json({
      success: true,
      message: result.message,
      data: null,
    });
  } catch (error) {
    next(error);
  }
};

const changePasswordController = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const result = await changePassword(req.user.id, currentPassword, newPassword, req);
    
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
  advancedRegisterController,
  advancedLoginController,
  refreshTokenController,
  logoutController,
  logoutAllController,
  requestPasswordResetController,
  resetPasswordController,
  verifyEmailController,
  changePasswordController,
};
