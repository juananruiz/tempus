# Quickstart Guide: Sistema de Control Horario PTGAS US

**Development Environment Setup** - Get the system running locally in 15 minutes

## 📋 Implementation Context

**Related Documents**:
- `plan.md` lines 99-142: Complete project structure
- `data-model.md` lines 221-297: Database migrations strategy
- `research.md` lines 1-40: Technology stack rationale
- `contracts/*.md`: All API endpoints to test

**Prerequisites From Research**:
- **Node.js 20+ LTS** (chosen for stability and performance - see `research.md` lines 1-10)
- **PostgreSQL 15+** (ACID compliance critical - see `research.md` lines 11-20)
- **Redis 7+** (session management and caching - see `research.md` lines 81-110)
- **Docker & Docker Compose** (consistent development environments)

**What This Guide Does**:
1. Sets up local Docker infrastructure (PostgreSQL + Redis)
2. Configures database with Prisma migrations (schema from `data-model.md`)
3. Seeds initial data (admin user, sample departments, test employees)
4. Starts backend API server (Fastify) and frontend dev server (Vite + React)
5. Validates setup with health checks and sample API calls

---

## Prerequisites

- **Node.js 20+ LTS** (use nvm: `nvm install --lts`)
- **PostgreSQL 15+** (via Docker recommended)
- **Redis 7+** (for sessions and caching)
- **Docker & Docker Compose** (for local development stack)
- **Git** (for version control)

## 🚀 Quick Setup

### 1. Clone and Setup Repository
```bash
git clone <repository-url> tempus
cd tempus

# Install dependencies for both backend and frontend
npm install                    # Root package.json for workspace
cd backend && npm install     # Backend dependencies
cd ../frontend && npm install # Frontend dependencies
```

### 2. Start Development Infrastructure
```bash
# Start PostgreSQL + Redis with Docker Compose
docker-compose -f docker/docker-compose.dev.yml up -d

# Wait for services to be ready (30 seconds)
docker-compose -f docker/docker-compose.dev.yml logs -f postgres redis
```

### 3. Database Setup
```bash
cd backend

# Copy environment template
cp .env.example .env

# Edit .env with your settings (database URLs, JWT secrets, etc.)
# Default values work for Docker setup

# Run database migrations
npx prisma migrate dev --name init

# Seed initial data (admin user, departments, etc.)
npx prisma db seed
```

### 4. Start Development Servers
```bash
# Terminal 1: Start backend API (port 3001)
cd backend
npm run dev

# Terminal 2: Start frontend (port 3000)
cd frontend  
npm run dev

# Terminal 3: Start test runners (optional)
npm run test:watch
```

### 5. Access Application
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **API Docs**: http://localhost:3001/docs (Swagger UI)
- **Database Admin**: http://localhost:5432 (pgAdmin if configured)

## 🔐 Default Login Credentials

After running seed data:

```
System Admin:
Email: admin@company.com
Password: tempus-admin-2025

HR Manager:
Email: hr@company.com  
Password: tempus-hr-2025

Supervisor:
Email: supervisor@company.com
Password: tempus-supervisor-2025

Employee:
Email: employee@company.com
Password: tempus-employee-2025
```

## 📁 Project Structure Overview

```
tempus/
├── backend/                 # Node.js API server
│   ├── src/
│   │   ├── controllers/     # HTTP request handlers
│   │   ├── services/        # Business logic layer
│   │   ├── models/          # Prisma database models
│   │   ├── middleware/      # Auth, validation, logging
│   │   └── utils/           # Helper functions
│   ├── tests/              # Backend test suite
│   ├── prisma/             # Database schema & migrations
│   └── package.json
│
├── frontend/               # React SPA application
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Route-level pages
│   │   ├── services/       # API client & data fetching
│   │   ├── hooks/          # Custom React hooks
│   │   └── utils/          # Frontend utilities
│   ├── tests/             # Frontend test suite
│   └── package.json
│
├── docker/                # Development & deployment configs
├── docs/                  # Additional documentation
└── package.json           # Workspace configuration
```

## ⚡ Development Workflow

### Daily Development
```bash
# 1. Pull latest changes
git pull origin main

# 2. Install any new dependencies
npm install

# 3. Run database migrations (if any)
cd backend && npx prisma migrate dev

# 4. Start development servers
npm run dev:all    # Starts backend + frontend + watch mode

# 5. Run tests before committing
npm run test:ci    # Full test suite
npm run lint       # Code quality checks
```

### Making Database Changes
```bash
# 1. Edit prisma/schema.prisma
# 2. Create and apply migration
npx prisma migrate dev --name descriptive-change-name

# 3. Generate updated TypeScript types
npx prisma generate

# 4. Update seed data if needed
npm run db:seed
```

### API Development
```bash
# Test specific endpoint
curl -X POST http://localhost:3001/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@company.com","password":"tempus-admin-2025"}'

# View API documentation
open http://localhost:3001/docs

# Run API tests
cd backend && npm run test:api
```

## 🧪 Testing Strategy

### Backend Testing
```bash
cd backend

# Unit tests (services, utilities)
npm run test:unit

# Integration tests (API endpoints + DB)
npm run test:integration

# E2E tests (full workflows)  
npm run test:e2e

# Load testing (performance validation)
npm run test:load
```

### Frontend Testing
```bash
cd frontend

# Component unit tests
npm run test:components

# E2E browser tests
npm run test:e2e

# Visual regression tests
npm run test:visual
```

## 📊 Monitoring & Debugging

### Local Development Monitoring
```bash
# View application logs
docker-compose -f docker/docker-compose.dev.yml logs -f app

# Database query monitoring
npx prisma studio    # Visual database browser

# Redis monitoring  
redis-cli monitor

# Performance profiling
npm run profile:api  # Backend performance
npm run analyze      # Frontend bundle analysis
```

### Common Debugging
```bash
# Reset database completely
npm run db:reset

# Clear Redis cache
redis-cli flushall

# View detailed error logs
tail -f backend/logs/error.log

# Check system resources
docker stats
```

## 🔧 Configuration

### Environment Variables (.env)
```bash
# Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/tempus_dev"
REDIS_URL="redis://localhost:6379"

# Security  
JWT_SECRET="your-super-secret-jwt-key-change-in-production"
JWT_REFRESH_SECRET="your-refresh-token-secret"

# Email (for notifications)
SMTP_HOST="localhost"
SMTP_PORT=587
SMTP_USER=""
SMTP_PASS=""

# File uploads
UPLOAD_MAX_SIZE="10MB"
ALLOWED_FILE_TYPES="pdf,doc,docx,jpg,png"

# External integrations
LDAP_URL=""           # Optional: Active Directory integration
SSO_PROVIDER=""       # Optional: Single Sign-On
```

### Feature Flags
```typescript
// Enable/disable features during development
export const FEATURE_FLAGS = {
  MOBILE_APP: false,           // Mobile app features
  ADVANCED_REPORTING: true,    // Complex reporting features  
  BIOMETRIC_AUTH: false,       // Fingerprint/face recognition
  GEOLOCATION: true,          // GPS location tracking
  OFFLINE_MODE: false,        // Offline capability
};
```

## 🚀 Deployment

### Production Build
```bash
# Build optimized frontend
cd frontend && npm run build

# Build backend (if using compilation)
cd backend && npm run build

# Run production locally (testing)
npm run start:prod
```

### Docker Production
```bash
# Build production images
docker build -f docker/Dockerfile.backend -t tempus-api .
docker build -f docker/Dockerfile.frontend -t tempus-web .

# Deploy with Docker Compose
docker-compose -f docker/docker-compose.prod.yml up -d
```

---

## 📚 Next Steps After Quickstart

### 1. Verify Setup Success
- [ ] Access frontend at http://localhost:3000
- [ ] Login with admin credentials (admin@company.com / tempus-admin-2025)
- [ ] Check API docs at http://localhost:3001/docs
- [ ] Verify database connection: `docker-compose logs postgres`
- [ ] Verify Redis connection: `docker-compose logs redis`

### 2. Understand the Architecture
**Read these in order**:
1. `plan.md` - Overall implementation plan and structure
2. `research.md` - Technology decisions and rationale
3. `data-model.md` - Complete database schema (what you just migrated)
4. `contracts/*.md` - API endpoints you can now test

### 3. Explore the Seeded Data
```bash
# Connect to PostgreSQL
docker exec -it tempus-postgres psql -U tempus -d tempus

# Explore tables
\dt                                    # List all tables
SELECT * FROM users;                  # See seeded users
SELECT * FROM departments;            # See department hierarchy
SELECT * FROM approval_chains;        # See approval configuration
```

**Seeded Data Includes**:
- 1 system_admin: admin@company.com
- 1 hr_admin: hr@company.com  
- 3 supervisors (Engineering, Sales, Operations)
- 10 workers across departments
- 3-level approval chains per department
- Work schedules (Mon-Fri, 9AM-5PM)

### 4. Test Core Workflows
**Reference**: `spec.md` lines 150-200 (Acceptance Scenarios)

**Test Scenario 1: Worker Clock In/Out**
```bash
# Reference: contracts/timesheet-api.md
curl -X POST http://localhost:3001/timesheet/clock-in \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"timestamp": "2025-10-04T09:00:00Z"}'
```

**Test Scenario 2: Submit Leave Request**
```bash
# Reference: contracts/leave-api.md
curl -X POST http://localhost:3001/leave/requests \
  -H "Authorization: Bearer $ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "leave_type": "vacation",
    "start_date": "2025-10-15",
    "end_date": "2025-10-19",
    "reason": "Family vacation"
  }'
```

**Test Scenario 3: Supervisor Approves**
```bash
# Login as supervisor first
# Reference: contracts/approval-api.md
curl -X GET http://localhost:3001/approvals/pending \
  -H "Authorization: Bearer $SUPERVISOR_TOKEN"

curl -X POST http://localhost:3001/approvals/{{id}}/approve \
  -H "Authorization: Bearer $SUPERVISOR_TOKEN"
```

### 5. Start Implementation Tasks
**Reference**: `tasks.md` - Complete implementation task list

**Recommended Order**:
1. Run all setup tasks (T001-T007) - **Already done if quickstart passed!**
2. Write contract tests (T008-T012) - These should fail (no implementation yet)
3. Write integration tests (T013-T017) - Based on acceptance scenarios above
4. Implement Prisma models (T018-T024) - Translate `data-model.md` to Prisma
5. Implement services (T025-T030) - Business logic from contracts + spec
6. Continue with controllers, middleware, frontend...

### 6. Development Workflow
```bash
# Run tests continuously
npm run test:watch

# Check code quality
npm run lint
npm run type-check

# Database operations
npx prisma studio              # Visual database browser
npx prisma migrate dev --name "feature_name"  # Create migration
npx prisma db seed             # Re-seed data

# View logs
docker-compose logs -f         # All services
docker-compose logs -f backend # Backend only
```

### 7. Troubleshooting Resources
- **Database Issues**: See `data-model.md` lines 221-297 (migration strategy)
- **Authentication Issues**: See `research.md` lines 40-65 (JWT pattern)
- **API Errors**: Check `contracts/*.md` error response formats
- **Performance Issues**: See `research.md` lines 81-110 (optimization patterns)

---

## 🎯 Success Criteria

You've successfully completed the quickstart if:
- ✅ Frontend loads without errors
- ✅ Can login with admin credentials
- ✅ Can see API documentation at /docs
- ✅ Database has seeded data (verify with psql)
- ✅ Can make API calls and get valid responses
- ✅ Tests run (even if they fail - that's expected in TDD!)

**Next Command**: Review `tasks.md` and start with T008 (write contract tests)
docker build -f docker/Dockerfile.frontend -t tempus-web .

# Run production stack
docker-compose -f docker/docker-compose.prod.yml up -d
```

## 📚 Additional Resources

- **API Documentation**: `/docs/api/` (detailed endpoint docs)
- **Database Schema**: `/docs/database/` (ERD and table specs)
- **Architecture Guide**: `/docs/architecture/` (system design)
- **Troubleshooting**: `/docs/troubleshooting/` (common issues)
- **Contributing**: `/CONTRIBUTING.md` (development guidelines)

## 🆘 Getting Help

1. **Check logs**: `npm run logs` for application logs
2. **Database issues**: Ensure PostgreSQL is running and migrations applied
3. **Port conflicts**: Change ports in `.env` if 3000/3001 are taken
4. **Permission errors**: Ensure Docker has proper permissions
5. **Performance issues**: Check system resources and database connections

**Happy coding! 🎉**