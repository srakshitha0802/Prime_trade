# Prime Trade API

A production-ready REST API with authentication and role-based access control, built with Node.js, Express, PostgreSQL, and Prisma ORM.(For MACOS)

## Features

- **Authentication**: JWT-based authentication with secure password hashing
- **Role-Based Access Control**: USER and ADMIN roles with appropriate permissions
- **Task Management**: Full CRUD operations on tasks with ownership validation
- **API Documentation**: Interactive Swagger/OpenAPI 3.0 documentation
- **Security**: Input validation, rate limiting, secure headers
- **Frontend**: React application for testing APIs

## Tech Stack

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Authentication**: JWT + bcrypt
- **Validation**: Zod
- **Documentation**: Swagger/OpenAPI 3.0

### Frontend
- **Framework**: React with Vite
- **Routing**: React Router
- **HTTP Client**: Axios

## Project Structure

```
prime-trade-api/
├── src/
│   ├── controllers/          # Route handlers
│   ├── middleware/          # Custom middleware
│   ├── routes/             # API routes
│   ├── services/           # Business logic
│   ├── utils/              # Utility functions
│   ├── validators/         # Input validation schemas
│   └── server.js           # Application entry point
├── prisma/
│   └── schema.prisma       # Database schema
├── frontend/               # React frontend
│   └── src/
│       ├── components/     # React components
│       └── App.jsx         # Main app component
├── .env.example            # Environment variables template
└── README.md               # This file
```

## Setup Instructions

### Prerequisites
- Node.js (v16 or higher)
- PostgreSQL
- npm or yarn

### Backend Setup

1. **Clone and install dependencies**
   ```bash
   cd prime-trade-api
   npm install
   ```

2. **Set up environment variables**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your configuration:
   ```env
   DATABASE_URL="postgresql://username:password@localhost:5432/prime_trade_db"
   JWT_SECRET="your-super-secret-jwt-key-change-this-in-production"
   PORT=3000
   NODE_ENV="development"
   ```

3. **Set up database**
   ```bash
   npx prisma migrate dev
   npx prisma generate
   ```

4. **Start the server**
   ```bash
   # Development
   npm run dev
   
   # Production
   npm start
   ```

The API will be available at `http://localhost:3000`
API documentation at `http://localhost:3000/api-docs`

### Frontend Setup

1. **Install dependencies**
   ```bash
   cd frontend
   npm install
   ```

2. **Start the development server**
   ```bash
   npm run dev
   ```

The frontend will be available at `http://localhost:5173`

## API Overview

### Authentication Endpoints

#### Register User
```http
POST /api/v1/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "role": "USER"
}
```

#### Login
```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

#### Get Profile
```http
GET /api/v1/auth/profile
Authorization: Bearer <token>
```

### Task Endpoints

#### Create Task
```http
POST /api/v1/tasks
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Complete project",
  "description": "Finish the REST API implementation",
  "status": "IN_PROGRESS"
}
```

#### Get Tasks
```http
GET /api/v1/tasks
Authorization: Bearer <token>
```

#### Get Task by ID
```http
GET /api/v1/tasks/:id
Authorization: Bearer <token>
```

#### Update Task
```http
PUT /api/v1/tasks/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Updated task title",
  "status": "COMPLETED"
}
```

#### Delete Task
```http
DELETE /api/v1/tasks/:id
Authorization: Bearer <token>
```

## Role-Based Access Control

- **USER**: Can only access and modify their own tasks
- **ADMIN**: Can access and modify all tasks in the system

## Security Features

- JWT-based authentication with secure token handling
- Password hashing using bcrypt with salt rounds
- Input validation and sanitization using Zod
- Rate limiting to prevent abuse
- Security headers using Helmet
- CORS configuration
- No hardcoded secrets

## Scalability Considerations

### Current Architecture
The current monolithic architecture is suitable for small to medium-sized applications. For large-scale production deployment, consider the following improvements:

### Recommended Scalability Enhancements

1. **Caching Strategy**
   - Implement Redis for session management and frequently accessed data
   - Cache API responses for read-heavy endpoints
   - Use CDN for static assets

2. **Database Optimization**
   - Implement database connection pooling
   - Add database indexes for frequently queried fields
   - Consider read replicas for read-heavy workloads
   - Implement database sharding for horizontal scaling

3. **Microservices Architecture**
   - Split authentication service as a separate microservice
   - Separate task management service
   - Implement API Gateway for routing and load balancing

4. **Load Balancing**
   - Use Nginx or cloud load balancers
   - Implement horizontal scaling with multiple app instances
   - Containerize with Docker for easy deployment

5. **Monitoring and Logging**
   - Implement structured logging with Winston
   - Add application monitoring (e.g., New Relic, DataDog)
   - Set up health check endpoints
   - Implement distributed tracing

6. **Message Queues**
   - Use RabbitMQ or AWS SQS for asynchronous processing
   - Implement background job processing for heavy operations

7. **API Gateway**
   - Implement rate limiting per user
   - Add API versioning strategy
   - Implement request/response transformation

### Performance Optimizations
- Implement database query optimization
- Add response compression
- Use HTTP/2 for better performance
- Implement GraphQL for efficient data fetching

## Development

### Running Tests
```bash
npm test
```

### Database Management
```bash
# View database
npx prisma studio

# Reset database
npx prisma migrate reset

# Generate Prisma client
npx prisma generate
```

## License

ISC License
# Prime_trade
# Prime_trade
# Prime_trade
