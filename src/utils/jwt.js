const jwt = require('jsonwebtoken');

const generateToken = (payload, expiresIn = null) => {
  const options = {};
  if (expiresIn) {
    options.expiresIn = expiresIn;
  } else {
    options.expiresIn = process.env.JWT_EXPIRES_IN || '7d';
  }
  
  return jwt.sign(payload, process.env.JWT_SECRET, options);
};

const verifyToken = (token) => {
  return jwt.verify(token, process.env.JWT_SECRET);
};

const generatePasswordResetToken = (email) => {
  return generateToken({ email, type: 'password_reset' }, '1h');
};

const generateEmailVerificationToken = (email) => {
  return generateToken({ email, type: 'email_verification' }, '24h');
};

module.exports = {
  generateToken,
  verifyToken,
  generatePasswordResetToken,
  generateEmailVerificationToken,
};
