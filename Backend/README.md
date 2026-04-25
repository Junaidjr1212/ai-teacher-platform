# CortexClass AI Backend

A comprehensive Node.js/Express.js backend for the CortexClass AI learning platform with PostgreSQL database.

## Features

- **Authentication**: JWT-based authentication with refresh tokens
- **User Management**: Role-based access control (student, teacher, admin)
- **AI Chat**: Chat sessions with AI tutor
- **Quiz System**: Create, take, and track quizzes
- **Study Planner**: Manage study plans, tasks, and habits
- **Notes**: Create and manage study notes
- **Analytics**: Track learning progress and performance
- **Subscription Management**: Handle subscription plans and payments
- **Admin Panel**: Comprehensive admin dashboard
- **Mock Tests**: Full-length practice tests
- **Notifications**: User notification system

## Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **Database**: PostgreSQL 15
- **Authentication**: JWT (jsonwebtoken)
- **Security**: Helmet, CORS, Rate Limiting
- **Logging**: Winston
- **Validation**: Joi

## Prerequisites

- Node.js 18 or higher
- Docker and Docker Compose
- PostgreSQL (if not using Docker)

## Installation

1. **Clone the repository**:
```bash
cd Backend
```

2. **Install dependencies**:
```bash
npm install
```

3. **Set up environment variables**:
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. **Start PostgreSQL with Docker**:
```bash
npm run docker:up
```

5. **Run database migrations**:
```bash
npm run migrate
```

6. **Seed the database**:
```bash
npm run seed
```

7. **Start the development server**:
```bash
npm run dev
```

The server will start on `http://localhost:5000`.

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `development` |
| `PORT` | Server port | `5000` |
| `DB_HOST` | Database host | `localhost` |
| `DB_PORT` | Database port | `5432` |
| `DB_NAME` | Database name | `cortexclass` |
| `DB_USER` | Database user | `postgres` |
| `DB_PASSWORD` | Database password | - |
| `JWT_SECRET` | JWT secret key | - |
| `JWT_REFRESH_SECRET` | JWT refresh secret | - |
| `FRONTEND_URL` | Frontend URL | `http://localhost:5173` |

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `POST /api/auth/refresh` - Refresh access token
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile

### Users
- `GET /api/users` - Get all users (admin)
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user (admin)
- `GET /api/users/stats` - Get user statistics (admin)

### Settings
- `GET /api/settings` - Get user settings
- `PUT /api/settings` - Update settings
- `GET /api/settings/profile` - Get profile
- `PUT /api/settings/profile` - Update profile
- `PUT /api/settings/preferences` - Update preferences
- `GET /api/settings/subjects` - Get all subjects

### AI Chat
- `POST /api/chat/message` - Send message
- `GET /api/chat/sessions` - Get chat sessions
- `GET /api/chat/sessions/:id` - Get session details
- `DELETE /api/chat/sessions/:id` - Delete session

### Quizzes
- `GET /api/quizzes` - Get all quizzes
- `GET /api/quizzes/:id` - Get quiz by ID
- `POST /api/quizzes` - Create quiz (teacher/admin)
- `PUT /api/quizzes/:id` - Update quiz
- `DELETE /api/quizzes/:id` - Delete quiz
- `POST /api/quizzes/:id/attempt` - Submit quiz attempt
- `GET /api/quizzes/attempts` - Get quiz attempts

### Study Planner
- `GET /api/study-planner` - Get study plans
- `POST /api/study-planner` - Create study plan
- `PUT /api/study-planner/:id` - Update study plan
- `DELETE /api/study-planner/:id` - Delete study plan
- `GET /api/study-planner/:id/tasks` - Get tasks
- `POST /api/study-planner/:id/tasks` - Create task
- `PUT /api/study-planner/:id/tasks/:taskId` - Update task
- `DELETE /api/study-planner/tasks/:taskId` - Delete task
- `GET /api/study-planner/habits` - Get habits
- `POST /api/study-planner/habits` - Create habit

### Notes
- `GET /api/notes` - Get all notes
- `GET /api/notes/subject/:subjectId` - Get notes by subject
- `POST /api/notes` - Create note
- `PUT /api/notes/:id` - Update note
- `DELETE /api/notes/:id` - Delete note
- `POST /api/notes/:id/generate-ai` - Generate AI notes

### Analytics
- `GET /api/analytics/dashboard` - Get dashboard analytics
- `GET /api/analytics/performance` - Get performance data
- `GET /api/analytics/subjects` - Get subject analytics
- `GET /api/analytics/study-time` - Get study time data
- `POST /api/analytics/track` - Track study session

### Subscriptions
- `GET /api/subscriptions/plans` - Get subscription plans
- `GET /api/subscriptions/my` - Get my subscription
- `POST /api/subscriptions/subscribe` - Subscribe to plan
- `POST /api/subscriptions/cancel` - Cancel subscription
- `GET /api/subscriptions/transactions` - Get transactions

### Admin
- `GET /api/admin/dashboard` - Get admin dashboard stats
- `GET /api/admin/users` - Get all users
- `PUT /api/admin/users/:id` - Update user
- `DELETE /api/admin/users/:id` - Delete user
- `GET /api/admin/courses` - Get all courses
- `POST /api/admin/courses` - Create course
- `GET /api/admin/transactions` - Get all transactions
- `GET /api/admin/reports` - Get system reports
- `GET /api/admin/logs` - Get admin logs

## Docker Commands

```bash
# Start all services
npm run docker:up

# Stop all services
npm run docker:down

# View logs
docker-compose logs -f backend

# Access PostgreSQL
docker-compose exec postgres psql -U postgres -d cortexclass

# Access pgAdmin
# Open http://localhost:5050 in browser
# Email: admin@cortex.com
# Password: admin123
```

## Default Credentials

- **Admin User**: admin@cortex.com / admin123

## Scripts

- `npm start` - Start production server
- `npm run dev` - Start development server with hot reload
- `npm run migrate` - Run database migrations
- `npm run seed` - Seed database with initial data
- `npm run db:reset` - Reset and seed database
- `npm run docker:up` - Start Docker services
- `npm run docker:down` - Stop Docker services

## Project Structure

```
Backend/
├── src/
│   ├── config/
│   │   └── database.js       # Database configuration
│   ├── controllers/          # Route controllers
│   ├── database/
│   │   ├── init.sql         # Database schema
│   │   ├── migrate.js       # Migration runner
│   │   └── seeds/           # Seed data
│   ├── middleware/          # Express middleware
│   ├── models/              # Database models
│   ├── routes/              # API routes
│   ├── utils/               # Utility functions
│   ├── app.js               # Express app setup
│   └── server.js            # Server entry point
├── docker-compose.yml       # Docker configuration
├── Dockerfile               # Backend Docker image
├── package.json
└── .env.example             # Environment variables template
```

## License

MIT
