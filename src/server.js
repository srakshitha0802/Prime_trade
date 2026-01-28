require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
const path = require('path');

const authRoutes = require('./routes/auth');
const taskRoutes = require('./routes/tasks');
const advancedAuthRoutes = require('./routes/advancedAuth');
const advancedTaskRoutes = require('./routes/advancedTasks');
const notificationRoutes = require('./routes/notifications');
const errorHandler = require('./middleware/errorHandler');
const { initializeWebSocket } = require('./utils/websocket');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

initializeWebSocket(server);

const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again later.',
  },
});

const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Prime Trade API - Advanced',
      version: '2.0.0',
      description: 'Production-ready REST API with advanced authentication, real-time notifications, and comprehensive task management',
    },
    servers: [
      {
        url: `http://localhost:${PORT}/api/v2`,
        description: 'Development server - Advanced Features',
      },
      {
        url: `http://localhost:${PORT}/api/v1`,
        description: 'Development server - Basic Features',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: ['./src/routes/*.js'],
};

const specs = swaggerJsdoc(swaggerOptions);

app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || "http://localhost:5173",
  credentials: true
}));
app.use(morgan('combined'));
app.use(limiter);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'Prime Trade Advanced API is running',
    version: '2.0.0',
    features: [
      'Advanced Authentication with Refresh Tokens',
      'Real-time Notifications via WebSocket',
      'File Upload Support',
      'Advanced Task Management',
      'Audit Logging',
      'Rate Limiting per User',
      'Email Verification',
      'Password Reset'
    ],
    documentation: '/api-docs',
    endpoints: {
      v1: '/api/v1 - Basic Features',
      v2: '/api/v2 - Advanced Features'
    }
  });
});

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/tasks', taskRoutes);

app.use('/api/v2/auth', advancedAuthRoutes);
app.use('/api/v2/tasks', advancedTaskRoutes);
app.use('/api/v2/notifications', notificationRoutes);

app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
    availableEndpoints: {
      v1: {
        auth: '/api/v1/auth',
        tasks: '/api/v1/tasks'
      },
      v2: {
        auth: '/api/v2/auth',
        tasks: '/api/v2/tasks',
        notifications: '/api/v2/notifications'
      }
    }
  });
});

app.use(errorHandler);

server.listen(PORT, () => {
  console.log(`🚀 Advanced Server running on port ${PORT}`);
  console.log(`📚 API Documentation: http://localhost:${PORT}/api-docs`);
  console.log(`🔌 WebSocket server initialized`);
  console.log(`🌍 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`📁 Uploads directory: ${path.join(__dirname, '../uploads')}`);
});

module.exports = app;
