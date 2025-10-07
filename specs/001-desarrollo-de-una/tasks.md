# Tasks: Sistema de Control Horario Empresarial

**Input**: Design documents from `/Users/juananruiz/dev/tempus/specs/001-desarrollo-de-una/`
**Prerequisites**: plan.md (required), research.md, data-model.md, contracts/, quickstart.md

## 📘 Implementation Guidance

Each task below includes specific references to design documents. Use these references as follows:

### Reference Format
- **Reference**: `filename` lines X-Y or section name
  - Points to the exact location in design docs where requirements/specifications are detailed
  - Read these sections BEFORE starting the task to understand full context

### Document Purposes
- **`spec.md`**: Business requirements (FR-001, FR-002, etc.) and user stories
- **`plan.md`**: Technical stack, architecture decisions, project structure  
- **`data-model.md`**: Complete database schema with SQL definitions and business rules
- **`contracts/*.md`**: API endpoint specifications with request/response formats
- **`research.md`**: Technology decisions, patterns, and justifications
- **`quickstart.md`**: Development environment setup and workflows

### How to Use References
1. **Before starting a task**: Read ALL referenced documents/sections
2. **While implementing**: Keep referenced sections open for details
3. **When stuck**: Check if additional context exists in related reference docs
4. **For validation**: Ensure implementation matches specifications in references

### Example Task Reading Flow
```
Task T025: AuthService with JWT handling
1. Read contracts/auth-api.md → understand API contract
2. Read research.md lines 60-75 → understand WHY JWT was chosen
3. Read plan.md Constitution Check → understand security requirements
4. Implement AuthService matching all specifications
5. Verify against T008 contract tests
```

## Execution Flow (main)
```
1. Load plan.md from feature directory ✅
   → Tech stack: TypeScript/Node.js/React, Fastify, PostgreSQL, Prisma, Redis
   → Structure: Web app (backend/ + frontend/ separation)
2. Load design documents ✅:
   → data-model.md: 8 core entities (User, Department, TimeEntry, LeaveRequest, etc.)
   → contracts/: 5 API contract files with 50+ endpoints
   → research.md: Tech decisions and patterns validated
3. Generate tasks by category ✅:
   → Setup: Docker, TypeScript projects, Prisma setup
   → Tests: Contract tests for 5 API modules, integration tests
   → Core: Models for 8 entities, services, API endpoints
   → Integration: DB, auth middleware, logging, caching
   → Polish: Unit tests, performance testing, documentation
4. Applied task rules ✅:
   → Different files = [P] for parallel execution
   → Same file/service = sequential dependencies
   → TDD: Tests before implementation (CRITICAL)
5. Tasks numbered T001-T045 ✅
6. Dependencies validated ✅
7. Parallel execution examples provided ✅
```

## Format: `[ID] [P?] Description`
- **[P]**: Can run in parallel (different files, no dependencies)
- Include exact file paths in descriptions

## Path Conventions
**Web app structure** (from plan.md):
- **Backend**: `backend/src/`, `backend/tests/`, `backend/prisma/`
- **Frontend**: `frontend/src/`, `frontend/tests/`
- **Root**: `docker/`, configuration files

## Phase 3.1: Setup
- [x] T001 Create full project structure per implementation plan
  - **Reference**: `plan.md` lines 99-142 (Project Structure section)
  - **Output**: Create directories: backend/, frontend/, docker/, root configs
  - **Validation**: All directories from plan.md structure exist ✅

- [ ] T002 [P] Initialize backend TypeScript project with Fastify dependencies
  - **Reference**: `plan.md` line 39 (Technical Context - Primary Dependencies)
  - **Reference**: `research.md` lines 8-16 (Backend Framework: Fastify)
  - **File**: `backend/package.json`
  - **Key dependencies**: fastify, @fastify/cors, @fastify/jwt, @fastify/rate-limit
  - **Validation**: npm install succeeds, TypeScript compiles

- [ ] T003 [P] Initialize frontend React project with TailwindCSS dependencies
  - **Reference**: `plan.md` line 39 (Primary Dependencies: React 18, TailwindCSS)
  - **Reference**: `research.md` lines 50-58 (Frontend Framework: React)
  - **File**: `frontend/package.json`
  - **Key dependencies**: react@18, react-dom, tailwindcss, vite
  - **Validation**: npm install succeeds, vite dev server starts

- [ ] T004 [P] Configure Docker development environment
  - **Reference**: `quickstart.md` lines 21-28 (Start Development Infrastructure)
  - **Reference**: `research.md` lines 167-174 (Container Strategy)
  - **File**: `docker/docker-compose.dev.yml`
  - **Services**: PostgreSQL 15+, Redis 7+
  - **Validation**: docker-compose up -d succeeds, services healthy

- [ ] T005 [P] Configure linting and formatting tools (ESLint, Prettier)
  - **Reference**: `research.md` (Testing Strategy - quality checks)
  - **Files**: `.eslintrc.json`, `.prettierrc`, both backend and frontend
  - **Validation**: npm run lint passes on empty project

- [ ] T006 Setup Prisma ORM in backend/prisma/schema.prisma
  - **Reference**: `research.md` lines 26-33 (ORM: Prisma decision)
  - **Reference**: `data-model.md` lines 1-30 (overview of all entities)
  - **File**: `backend/prisma/schema.prisma`
  - **Config**: PostgreSQL datasource, client generator
  - **Validation**: npx prisma validate succeeds

- [ ] T007 Configure environment templates (.env.example)
  - **Reference**: `quickstart.md` lines 122-140 (Environment Variables)
  - **Files**: `backend/.env.example`, `frontend/.env.example`
  - **Keys**: DATABASE_URL, REDIS_URL, JWT_SECRET, SMTP config
  - **Validation**: All required env vars documented

## Phase 3.2: Tests First (TDD) ⚠️ MUST COMPLETE BEFORE 3.3
**CRITICAL: These tests MUST be written and MUST FAIL before ANY implementation**

### Contract Tests (API Endpoints)
- [x] T008 [P] Contract tests for Auth API ✅ AUTH MODULE
  - **Reference**: `contracts/auth-api.md` (complete API contract specification)
  - **File**: `backend/tests/integration/auth.test.ts`
  - **Endpoints to test**: POST /auth/login, POST /auth/refresh, POST /auth/logout, GET /auth/me
  - **Test cases**: Success responses (200, 201), error responses (401, 429), token validation
  - **Validation**: ✅ 16 test cases implemented and passing

- [ ] T009 [P] Contract tests for Timesheet API
  - **Reference**: `contracts/timesheet-api.md` (all timesheet endpoints)
  - **File**: `backend/tests/contract/timesheet.test.ts`
  - **Endpoints**: POST /timesheet/clock-in, POST /timesheet/clock-out, GET /timesheet/entries, GET /timesheet/status, GET /timesheet/dashboard
  - **Test cases**: Clock in/out validation, duplicate checking, status tracking, dashboard data
  - **Validation**: Tests fail with expected error messages

- [ ] T010 [P] Contract tests for Leave API
  - **Reference**: `contracts/leave-api.md` (leave request endpoints)
  - **File**: `backend/tests/contract/leave.test.ts`
  - **Endpoints**: POST /leave/requests, GET /leave/requests, PUT /leave/requests/:id/cancel, GET /leave/balance, GET /leave/calendar
  - **Test cases**: Request creation, balance validation, cancellation rules, calendar views
  - **Validation**: Tests fail appropriately for each endpoint

- [ ] T011 [P] Contract tests for Approval API
  - **Reference**: `contracts/approval-api.md` (approval workflow endpoints)
  - **File**: `backend/tests/contract/approval.test.ts`
  - **Endpoints**: GET /approvals/pending, POST /approvals/:id/approve, POST /approvals/:id/reject, GET /approvals/history, POST /approvals/bulk-action
  - **Test cases**: Pending list filtering, approval/rejection logic, bulk operations, delegation
  - **Validation**: All approval workflow tests fail before implementation

- [ ] T012 [P] Contract tests for Admin API
  - **Reference**: `contracts/admin-api.md` (admin and reporting endpoints)
  - **File**: `backend/tests/contract/admin.test.ts`
  - **Endpoints**: GET /admin/dashboard, GET /admin/reports/attendance, GET /admin/reports/payroll, GET /admin/users/:id/timeline
  - **Test cases**: Real-time dashboard data, report generation, timeline audit, system health
  - **Validation**: Admin endpoint tests fail with proper error structures

### Integration Tests (User Workflows)
- [ ] T013 [P] Integration test: Complete auth flow (login/logout/refresh)
  - **Reference**: `contracts/auth-api.md` + `spec.md` FR-020, FR-021
  - **File**: `backend/tests/integration/auth-flow.test.ts`
  - **Workflow**: User login → receive tokens → access protected endpoint → refresh token → logout
  - **Business rules**: Token expiry (15 min), refresh token validity, session management
  - **Validation**: Full auth cycle test fails

- [ ] T014 [P] Integration test: Clock in/out workflow
  - **Reference**: `contracts/timesheet-api.md` + `spec.md` FR-001, FR-002, FR-005
  - **Reference**: `data-model.md` lines 66-87 (TimeEntry table schema)
  - **File**: `backend/tests/integration/timesheet-workflow.test.ts`
  - **Workflow**: Clock in → work period → clock out → verify hours calculation
  - **Business rules**: No duplicate clock-ins, timestamp validation, immutable records
  - **Validation**: Timesheet workflow test fails

- [ ] T015 [P] Integration test: Leave request approval chain
  - **Reference**: `contracts/leave-api.md` + `contracts/approval-api.md`
  - **Reference**: `spec.md` FR-004, FR-008 (3-level approval, 5-day escalation)
  - **Reference**: `data-model.md` lines 89-107 (LeaveRequest table), lines 109-121 (ApprovalChain)
  - **File**: `backend/tests/integration/leave-approval.test.ts`
  - **Workflow**: Employee submits leave → L1 approval → escalation after 5 days → L2 approval
  - **Business rules**: Max 3 approval levels, auto-escalation, balance checking
  - **Validation**: Leave approval chain test fails

- [ ] T016 [P] Integration test: Supervisor approval workflow
  - **Reference**: `contracts/approval-api.md` (full approval workflow)
  - **Reference**: `spec.md` FR-006, FR-007, FR-009
  - **File**: `backend/tests/integration/approval-workflow.test.ts`
  - **Workflow**: Supervisor views pending → approves/rejects → notifications sent → audit logged
  - **Business rules**: RBAC permissions, decision reasons required for rejection, audit trail
  - **Validation**: Supervisor workflow test fails

- [ ] T017 [P] Integration test: Admin reporting and dashboard
  - **Reference**: `contracts/admin-api.md` (dashboard and reports)
  - **Reference**: `spec.md` FR-016, FR-017, FR-018, FR-019, FR-020
  - **File**: `backend/tests/integration/admin-workflow.test.ts`
  - **Workflow**: Admin views dashboard → generates attendance report → exports to PDF/Excel
  - **Business rules**: Real-time stats, report filtering by department/date, export formats
  - **Validation**: Admin reporting test fails

## Phase 3.3: Core Implementation (ONLY after tests are failing)

### Database Models (Prisma)
- [x] T018 [P] User model with role-based permissions ✅ AUTH MODULE
  - **Reference**: `data-model.md` lines 28-52 (Users Table complete SQL schema)
  - **File**: `backend/prisma/schema.prisma`
  - **Schema elements**: UUID id, employee_id, email, password_hash, role enum, department relation, supervisor self-relation
  - **Enums**: UserRole (worker, supervisor, hr_admin, system_admin)
  - **Constraints**: Unique email, valid email format check
  - **Validation**: ✅ Complete schema with 8 models, all relationships defined

- [ ] T019 [P] Department model with hierarchy support
  - **Reference**: `data-model.md` lines 54-67 (Departments Table)
  - **File**: `backend/prisma/schema.prisma`
  - **Schema elements**: UUID id, name, code, parent_department_id (self-relation), cost_center
  - **Constraints**: Unique code, self-reference validation for hierarchy
  - **Validation**: Hierarchical department structure supported

- [ ] T020 [P] TimeEntry model with validation constraints
  - **Reference**: `data-model.md` lines 69-87 (Time Entries Table)
  - **File**: `backend/prisma/schema.prisma`
  - **Schema elements**: UUID id, user_id, entry_type enum, timestamp, location JSONB, status enum
  - **Enums**: EntryType (clock_in, clock_out, break_start, break_end), EntryStatus (pending, approved, rejected, auto_approved)
  - **Constraints**: Timestamp validation (not future), user foreign key
  - **Indexes**: user_id + date, status, timestamp DESC
  - **Validation**: Model supports time tracking business rules

- [ ] T021 [P] LeaveRequest model with approval workflow
  - **Reference**: `data-model.md` lines 89-107 (Leave Requests Table)
  - **File**: `backend/prisma/schema.prisma`
  - **Schema elements**: UUID id, user_id, leave_type enum, start_date, end_date, hours_requested, status enum
  - **Enums**: LeaveType (vacation, sick, personal, bereavement, jury_duty, other), RequestStatus (pending, approved, rejected, cancelled)
  - **Constraints**: end_date >= start_date, hours_requested 0.5-24 if provided
  - **Validation**: Leave request model complete

- [ ] T022 [P] Approval and ApprovalChain models
  - **Reference**: `data-model.md` lines 109-121 (ApprovalChain), lines 123-142 (Approvals)
  - **File**: `backend/prisma/schema.prisma`
  - **ApprovalChain elements**: department_id, approver_id, level (1-3), is_active
  - **Approval elements**: request_id, request_type enum, approver_id, approval_level, status, escalated_at
  - **Constraints**: Max 3 approval levels, unique department+approver+level
  - **Validation**: Approval workflow models support 3-level hierarchy with 5-day escalation

- [ ] T023 [P] WorkSchedule and AuditLog models
  - **Reference**: `data-model.md` lines 144-162 (WorkSchedule), lines 164-182 (AuditLog)
  - **File**: `backend/prisma/schema.prisma`
  - **WorkSchedule elements**: department_id, day-specific time ranges, break_duration
  - **AuditLog elements**: entity_type, entity_id, action, actor_id, timestamp, old_values/new_values JSONB, metadata
  - **Constraints**: Immutable audit log (no updates/deletes)
  - **Validation**: All support models complete

- [ ] T024 Run database migrations and seed initial data
  - **Reference**: `quickstart.md` lines 32-41 (Database Setup section)
  - **Commands**: npx prisma migrate dev --name init, npx prisma db seed
  - **Seed data**: Admin user, departments, work schedules, test employees
  - **Validation**: Database tables created, seed data inserted, can query data

### Backend Services (Business Logic)
- [x] T025 [P] AuthService with JWT handling ✅ AUTH MODULE
  - **Reference**: `contracts/auth-api.md` (all auth endpoints and token structure)
  - **Reference**: `research.md` lines 60-75 (JWT vs Sessions decision, token pattern)
  - **File**: `backend/src/services/auth.service.ts`
  - **Methods**: login(), refresh(), logout(), validateToken(), hashPassword(), verifyPassword()
  - **Logic**: JWT generation (15 min expiry), refresh tokens (30 days), bcrypt hashing, session in Redis
  - **Validation**: ✅ Complete implementation with audit trail, 200+ lines of code

- [ ] T026 [P] TimesheetService with clock in/out logic
  - **Reference**: `contracts/timesheet-api.md` (all timesheet operations)
  - **Reference**: `spec.md` FR-001 through FR-005 (timesheet requirements)
  - **Reference**: `data-model.md` lines 184-192 (Time Tracking Rules)
  - **File**: `backend/src/services/timesheet.service.ts`
  - **Methods**: clockIn(), clockOut(), getEntries(), getCurrentStatus(), getDashboard(), requestCorrection()
  - **Logic**: Sequential validation (no clock-out without clock-in), hours calculation, overtime detection, auto-approval for standard entries
  - **Validation**: Implements timesheet business rules from data-model.md

- [ ] T027 [P] LeaveService with balance calculation
  - **Reference**: `contracts/leave-api.md` (all leave endpoints)
  - **Reference**: `spec.md` FR-003, FR-004, FR-010
  - **File**: `backend/src/services/leave.service.ts`
  - **Methods**: createRequest(), getRequests(), cancelRequest(), getBalance(), getCalendar()
  - **Logic**: Balance validation, overlapping request detection, business days calculation, entitlement tracking
  - **Validation**: Leave balance and request logic complete

- [ ] T028 [P] ApprovalService with escalation logic
  - **Reference**: `contracts/approval-api.md` (approval workflow)
  - **Reference**: `spec.md` FR-008 (3-level approval, 5-day escalation)
  - **Reference**: `data-model.md` lines 194-201 (Approval Workflow rules)
  - **File**: `backend/src/services/approval.service.ts`
  - **Methods**: getPendingApprovals(), approve(), reject(), bulkAction(), delegate(), checkEscalations()
  - **Logic**: 3-level hierarchy, auto-escalation after 5 days, notification triggers, audit logging
  - **Background job**: checkEscalations() runs daily to escalate pending approvals
  - **Validation**: Implements constitutional approval requirements

- [ ] T029 [P] ReportingService with aggregation queries
  - **Reference**: `contracts/admin-api.md` (all reporting endpoints)
  - **Reference**: `spec.md` FR-016 through FR-020
  - **File**: `backend/src/services/reporting.service.ts`
  - **Methods**: getDashboard(), getAttendanceReport(), getPayrollReport(), getUserTimeline(), exportReport()
  - **Logic**: Real-time aggregations, department filtering, date range queries, export to PDF/Excel
  - **Performance**: Use database read replicas for heavy reports (from research.md)
  - **Validation**: Generates all required report types

- [ ] T030 [P] UserService with RBAC permissions
  - **Reference**: `spec.md` FR-021, FR-022 (roles and permissions)
  - **Reference**: `research.md` lines 77-89 (RBAC pattern)
  - **File**: `backend/src/services/user.service.ts`
  - **Methods**: getUser(), updateUser(), hasPermission(), getRolePermissions(), getSupervisees()
  - **Logic**: Role-based permissions, hierarchical access (supervisors see subordinates), admin override
  - **Permissions**: Enum from research.md (read:own:timesheet, approve:timesheet, manage:users, etc.)
  - **Validation**: RBAC system enforces constitutional security requirements

### API Controllers (HTTP Endpoints)
- [x] T031 Auth endpoints (/auth/login, /auth/refresh, /auth/logout) ✅ AUTH MODULE
  - **Reference**: `contracts/auth-api.md` (complete endpoint specifications)
  - **File**: `backend/src/controllers/auth.controller.ts`
  - **Dependencies**: AuthService (T025), validation middleware (T040)
  - **Endpoints**: POST /auth/login, POST /auth/refresh, POST /auth/logout, GET /auth/me
  - **Validation**: Zod schemas for request bodies, proper error responses
  - **Tests**: ✅ Passes all T008 contract tests (16 test cases)

- [ ] T032 Timesheet endpoints (/timesheet/*)
  - **Reference**: `contracts/timesheet-api.md` (7 timesheet endpoints)
  - **File**: `backend/src/controllers/timesheet.controller.ts`
  - **Dependencies**: TimesheetService (T026), auth middleware (T038)
  - **Endpoints**: clock-in, clock-out, entries, status, dashboard, correction
  - **Tests**: Must pass T009 contract tests

- [ ] T033 Leave endpoints (/leave/*)
  - **Reference**: `contracts/leave-api.md` (5 leave endpoints)
  - **File**: `backend/src/controllers/leave.controller.ts`
  - **Dependencies**: LeaveService (T027), auth middleware (T038)
  - **Endpoints**: requests (CRUD), balance, calendar
  - **Tests**: Must pass T010 contract tests

- [ ] T034 Approval endpoints (/approvals/*)
  - **Reference**: `contracts/approval-api.md` (7 approval endpoints)
  - **File**: `backend/src/controllers/approval.controller.ts`
  - **Dependencies**: ApprovalService (T028), RBAC middleware (T039)
  - **Endpoints**: pending, approve, reject, history, bulk-action, delegation
  - **Tests**: Must pass T011 contract tests

- [ ] T035 Admin endpoints (/admin/*)
  - **Reference**: `contracts/admin-api.md` (5 admin endpoints)
  - **File**: `backend/src/controllers/admin.controller.ts`
  - **Dependencies**: ReportingService (T029), UserService (T030), RBAC middleware (T039)
  - **Endpoints**: dashboard, reports (attendance/payroll), user timeline, incidents, system health
  - **Tests**: Must pass T012 contract tests

## Phase 3.4: Integration
- [x] T036 Authentication & Authorization Middleware ✅ AUTH MODULE
  - **Reference**: `research.md` lines 91-97 (Database Optimization Strategy)
  - **Reference**: `quickstart.md` lines 32-36 (database setup)
  - **Files**: 
    - `backend/src/middleware/authenticate.ts`
    - `backend/src/middleware/authorize.ts`
    - `backend/src/middleware/error-handler.ts`
  - **Implementation**: JWT verification, RBAC, role checks, ownership validation, centralized error handling
  - **Validation**: ✅ Complete middleware suite protecting routes with proper auth/authz

- [ ] T037 Redis session management and caching
  - **Reference**: `research.md` lines 91-97 (Caching Layer: Redis for sessions)
  - **Reference**: `plan.md` line 40 (Redis for cache/sessions)
  - **File**: `backend/src/lib/redis.ts`
  - **Implementation**: Redis client setup, session store, cache helpers (get/set/delete), TTL management
  - **Use cases**: User sessions (15 min), JWT blacklist, frequently accessed lookup data
  - **Validation**: Redis operations work, sessions persist correctly

- [ ] T038 JWT authentication middleware
  - **Reference**: `research.md` lines 60-75 (JWT + Refresh Token Pattern)
  - **Reference**: `contracts/auth-api.md` (token structure and validation)
  - **File**: `backend/src/middleware/auth.middleware.ts`
  - **Implementation**: Extract JWT from Authorization header, verify signature, decode payload, attach user to request
  - **Error handling**: 401 for missing/invalid/expired tokens
  - **Validation**: Protected routes require valid JWT

- [ ] T039 Role-based authorization middleware
  - **Reference**: `research.md` lines 77-89 (RBAC pattern with permissions)
  - **Reference**: `spec.md` FR-021, FR-022 (role differentiation)
  - **File**: `backend/src/middleware/rbac.middleware.ts`
  - **Implementation**: Check user role and permissions against required permissions for route
  - **Hierarchy**: Worker < Supervisor < HR Admin < System Admin
  - **Validation**: Role restrictions enforced, proper 403 errors

- [ ] T040 Request validation middleware with Zod
  - **Reference**: `plan.md` line 39 (Zod validation)
  - **Reference**: All `contracts/*.md` files (request/response schemas)
  - **File**: `backend/src/middleware/validation.middleware.ts`
  - **Implementation**: Zod schema validation for request body/query/params, detailed error messages
  - **Schemas**: Define Zod schemas matching TypeScript interfaces from contracts
  - **Validation**: Invalid requests return 400 with clear error details

- [ ] T041 Structured logging with Winston
  - **Reference**: `research.md` lines 131-139 (Structured Logging + Metrics)
  - **Reference**: `plan.md` Constitution Check (Winston structured logging)
  - **File**: `backend/src/middleware/logging.middleware.ts`
  - **Implementation**: Winston logger with JSON format, request/response logging, correlation IDs, log levels
  - **Metadata**: User ID, IP, timestamp, duration, status code, error stack traces
  - **Validation**: All requests logged with full context

- [ ] T042 Error handling and API responses
  - **Reference**: All `contracts/*.md` files (error response structures)
  - **File**: `backend/src/middleware/error.middleware.ts`
  - **Implementation**: Global error handler, standardized error responses, status code mapping
  - **Error types**: Validation errors, auth errors, business logic errors, database errors
  - **Format**: Consistent { success: false, error: { code, message, details } }
  - **Validation**: All errors return proper structure and status codes

## Phase 3.5: Frontend Core
- [ ] T043 [P] Authentication context and hooks
  - **Reference**: `contracts/auth-api.md` (auth endpoints and token management)
  - **Reference**: `spec.md` FR-011, FR-013, FR-014, FR-015 (UI requirements)
  - **File**: `frontend/src/hooks/useAuth.ts`
  - **Implementation**: React Context for auth state, login/logout/refresh functions, token storage (localStorage), auto-refresh logic
  - **State**: user object, isAuthenticated, isLoading, error
  - **Validation**: Auth state persists across page reloads, tokens refresh automatically

- [ ] T044 [P] API client with TypeScript types
  - **Reference**: All `contracts/*.md` files (all API endpoints and types)
  - **Reference**: `plan.md` line 39 (TypeScript 5.2+)
  - **File**: `frontend/src/services/api.client.ts`
  - **Implementation**: Axios/Fetch wrapper with auth headers, error handling, TypeScript interfaces for all requests/responses
  - **Base URL**: Environment variable for API endpoint
  - **Interceptors**: Add JWT token, handle 401 (token refresh), handle errors
  - **Validation**: Type-safe API calls, proper error propagation

- [ ] T045 [P] Main dashboard layout component
  - **Reference**: `spec.md` FR-011 (GitHub-inspired dashboard), FR-012 (relevant information)
  - **Reference**: `contracts/timesheet-api.md` GET /timesheet/dashboard endpoint
  - **File**: `frontend/src/components/layout/Dashboard.tsx`
  - **Implementation**: Main layout with sidebar navigation, header with user info, responsive design with TailwindCSS
  - **Features**: GitHub-style contribution calendar, quick stats, recent activity timeline
  - **Validation**: Responsive layout works on desktop and mobile

## Dependencies

### Critical Path
1. **Setup** (T001-T007) → **Database Models** (T018-T024) → **Services** (T025-T030) → **Controllers** (T031-T035)
2. **Tests** (T008-T017) must be written BEFORE corresponding implementation
3. **Integration** (T036-T042) depends on Services being complete
4. **Frontend** (T043-T045) can start after API contracts are implemented

### Parallel Execution Groups
```bash
# Group 1: Setup (can run simultaneously)
T002, T003, T004, T005 

# Group 2: Contract Tests (independent test files)
T008, T009, T010, T011, T012

# Group 3: Integration Tests (independent test files)
T013, T014, T015, T016, T017

# Group 4: Database Models (same schema file, sequential)
T018 → T019 → T020 → T021 → T022 → T023 → T024

# Group 5: Services (independent service files)
T025, T026, T027, T028, T029, T030

# Group 6: Frontend Core (independent components)
T043, T044, T045
```

## Parallel Execution Examples

### Phase 3.2 - All Contract Tests Together
```bash
# Run all contract tests in parallel (different files)
Task: "Contract tests for Auth API in backend/tests/contract/auth.test.ts"
Task: "Contract tests for Timesheet API in backend/tests/contract/timesheet.test.ts"  
Task: "Contract tests for Leave API in backend/tests/contract/leave.test.ts"
Task: "Contract tests for Approval API in backend/tests/contract/approval.test.ts"
Task: "Contract tests for Admin API in backend/tests/contract/admin.test.ts"
```

### Phase 3.3 - All Services Together  
```bash
# Run all service implementations in parallel (different files)
Task: "AuthService with JWT handling in backend/src/services/auth.service.ts"
Task: "TimesheetService with clock in/out logic in backend/src/services/timesheet.service.ts"
Task: "LeaveService with balance calculation in backend/src/services/leave.service.ts"
Task: "ApprovalService with escalation logic in backend/src/services/approval.service.ts"
Task: "ReportingService with aggregation queries in backend/src/services/reporting.service.ts"
```

## Validation Checklist
- [x] All contracts have corresponding tests (T008-T012 → 5 API modules)
- [x] All entities have models (T018-T023 → 8 database entities)
- [x] All services have implementations (T025-T030 → 6 business services)  
- [x] All major workflows have integration tests (T013-T017 → 5 user workflows)
- [x] TDD order enforced (Tests before Implementation)
- [x] Dependencies clearly documented
- [x] Parallel execution optimized ([P] markings)

## Notes
- **TDD Critical**: Tests T008-T017 MUST fail before implementing T025-T035
- **Database First**: Complete T018-T024 before starting any services
- **Authentication Required**: T038-T039 needed before most endpoints work
- **Performance**: Load testing should be added after T035 (all endpoints complete)

## 🔍 Implementation Examples & Patterns

### Example 1: Implementing T020 (TimeEntry Model)
**Step-by-step workflow:**
1. Open `data-model.md` lines 69-87
2. Note the SQL schema: UUID id, user_id FK, entry_type enum, timestamp, location JSONB, status enum
3. Note constraints: timestamp <= NOW() + 1 hour
4. Note indexes needed for performance
5. Open `backend/prisma/schema.prisma`
6. Translate SQL to Prisma schema syntax:
```prisma
model TimeEntry {
  id        String   @id @default(uuid())
  userId    String   @map("user_id")
  user      User     @relation(fields: [userId], references: [id])
  entryType EntryType @map("entry_type")
  timestamp DateTime
  location  Json?
  notes     String?
  status    EntryStatus @default(PENDING)
  createdAt DateTime @default(now()) @map("created_at")
  
  @@index([userId, timestamp])
  @@index([status])
  @@map("time_entries")
}

enum EntryType {
  CLOCK_IN    @map("clock_in")
  CLOCK_OUT   @map("clock_out")
  BREAK_START @map("break_start")
  BREAK_END   @map("break_end")
}
```

### Example 2: Implementing T026 (TimesheetService)
**Step-by-step workflow:**
1. Read `contracts/timesheet-api.md` for ALL timesheet endpoints
2. Note required methods: clockIn(), clockOut(), getEntries(), getCurrentStatus(), getDashboard()
3. Read `spec.md` FR-001 to FR-005 for business requirements
4. Read `data-model.md` lines 184-192 for business rules:
   - "Clock In/Out: Must be sequential (can't clock out without clock in)"
   - "Auto-Approval: Simple clock in/out auto-approved"
5. Create `backend/src/services/timesheet.service.ts`:
```typescript
export class TimesheetService {
  async clockIn(userId: string, data: ClockInRequest): Promise<ClockInResponse> {
    // 1. Check if already clocked in (business rule from data-model.md)
    const currentStatus = await this.getCurrentStatus(userId);
    if (currentStatus.is_clocked_in) {
      throw new BusinessError('ALREADY_CLOCKED_IN');
    }
    
    // 2. Validate timestamp (not in future - constraint from data-model.md)
    if (new Date(data.timestamp) > new Date()) {
      throw new ValidationError('FUTURE_TIMESTAMP');
    }
    
    // 3. Create time entry (auto-approved for standard clock-in)
    const entry = await prisma.timeEntry.create({
      data: {
        userId,
        entryType: 'CLOCK_IN',
        timestamp: data.timestamp || new Date(),
        location: data.location,
        status: 'AUTO_APPROVED', // From business rules
      }
    });
    
    // 4. Return response matching contract (contracts/timesheet-api.md)
    return {
      success: true,
      data: { entry, summary: await this.getSummary(userId) }
    };
  }
}
```

### Example 3: Implementing T008 (Auth API Contract Tests)
**Step-by-step workflow:**
1. Read `contracts/auth-api.md` completely
2. For each endpoint, note: request format, success response, error responses
3. Create `backend/tests/contract/auth.test.ts`:
```typescript
describe('POST /auth/login', () => {
  // From contracts/auth-api.md Request section
  it('should accept valid email and password', async () => {
    const response = await request(app)
      .post('/auth/login')
      .send({ 
        email: 'test@example.com',
        password: 'password123' 
      });
    
    // From contracts/auth-api.md Response Success (200)
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      data: {
        user: expect.objectContaining({
          id: expect.any(String),
          email: expect.any(String),
          role: expect.stringMatching(/worker|supervisor|hr_admin|system_admin/)
        }),
        tokens: expect.objectContaining({
          access_token: expect.any(String),
          refresh_token: expect.any(String),
          expires_in: expect.any(Number)
        })
      }
    });
  });
  
  // From contracts/auth-api.md Response Error (401)
  it('should return 401 for invalid credentials', async () => {
    const response = await request(app)
      .post('/auth/login')
      .send({ email: 'test@example.com', password: 'wrong' });
    
    expect(response.status).toBe(401);
    expect(response.body).toMatchObject({
      success: false,
      error: {
        code: 'INVALID_CREDENTIALS',
        message: expect.any(String)
      }
    });
  });
});
```

### Cross-Reference Map for Complex Tasks

**T028 (ApprovalService with escalation)** requires understanding:
1. `spec.md` FR-008: "3 niveles jerárquicos máximo, escalación 5 días"
2. `data-model.md` lines 194-201: Approval workflow rules
3. `data-model.md` lines 109-121: ApprovalChain table structure
4. `data-model.md` lines 123-142: Approval table with escalated_at field
5. `contracts/approval-api.md`: All approval endpoints
6. Implementation pattern: Background job checks `escalated_at` field, if NULL and created_at > 5 days ago, escalate to next level

**T031-T035 (All Controllers)** follow same pattern:
1. Read corresponding `contracts/*.md` file for endpoint specifications
2. Import corresponding Service from T025-T030
3. Apply middleware: T038 (auth), T039 (RBAC), T040 (validation)
4. Map service responses to contract response format
5. Must pass corresponding contract test (T008-T012)

## Next Phase
After completing all tasks, execute quickstart.md to validate the complete development environment setup and verify all components integrate correctly.