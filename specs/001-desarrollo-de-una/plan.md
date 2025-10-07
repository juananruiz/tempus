
# Implementation Plan: Sistema de Control Horario Empresarial

**Branch**: `001-desarrollo-de-una` | **Date**: 2025-09-27 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `/Users/juananruiz/dev/tempus/specs/001-desarrollo-de-una/spec.md`

## Execution Flow (/plan command scope)
```
1. Load feature spec from Input path
   → If not found: ERROR "No feature spec at {path}"
2. Fill Technical Context (scan for NEEDS CLARIFICATION)
   → Detect Project Type from file system structure or context (web=frontend+backend, mobile=app+api)
   → Set Structure Decision based on project type
3. Fill the Constitution Check section based on the content of the constitution document.
4. Evaluate Constitution Check section below
   → If violations exist: Document in Complexity Tracking
   → If no justification possible: ERROR "Simplify approach first"
   → Update Progress Tracking: Initial Constitution Check
5. Execute Phase 0 → research.md
   → If NEEDS CLARIFICATION remain: ERROR "Resolve unknowns"
6. Execute Phase 1 → contracts, data-model.md, quickstart.md, agent-specific template file (e.g., `CLAUDE.md` for Claude Code, `.github/copilot-instructions.md` for GitHub Copilot, `GEMINI.md` for Gemini CLI, `QWEN.md` for Qwen Code or `AGENTS.md` for opencode).
7. Re-evaluate Constitution Check section
   → If new violations: Refactor design, return to Phase 1
   → Update Progress Tracking: Post-Design Constitution Check
8. Plan Phase 2 → Describe task generation approach (DO NOT create tasks.md)
9. STOP - Ready for /tasks command
```

**IMPORTANT**: The /plan command STOPS at step 7. Phases 2-4 are executed by other commands:
- Phase 2: /tasks command creates tasks.md
- Phase 3-4: Implementation execution (manual or via tools)

## Summary
Sistema web empresarial para control horario de 3000+ trabajadores con marcajes de entrada/salida, gestión de ausencias/vacaciones, cadena de aprobaciones jerárquica (máximo 3 niveles), y reportes administrativos. Dashboard estilo GitHub para empleados, interfaces específicas para supervisores y administradores con reportes en tiempo real. Arquitectura moderna con énfasis en estabilidad, mantenibilidad y adaptabilidad a cambios normativos.

## 📖 Implementation Guidance

**How to Use This Plan**:
This plan provides a complete implementation roadmap with explicit references to design documents. Each phase below indicates exactly where to find the detailed specifications needed for implementation.

**Reference Format**:
- `filename` lines X-Y → Read specific line range for implementation details
- `filename` (section name) → Read entire section for context
- Multiple references → Combine information from all sources

**Reading Flow Example**:
When implementing a task like "Create TimeEntry model":
1. Read `data-model.md` lines 69-87 for SQL schema definition
2. Read `data-model.md` lines 184-192 for business validation rules
3. Read `research.md` lines 20-40 for ORM choice rationale (Prisma)
4. Combine all information to create Prisma model with proper constraints

**Key Design Documents**:
- `spec.md` - Business requirements and acceptance criteria (source of truth for "what")
- `research.md` - Technology decisions and patterns (explains "why")
- `data-model.md` - Complete database schema with constraints (defines "data structure")
- `contracts/*.md` - API endpoint specifications (defines "interfaces")
- `quickstart.md` - Development environment setup (explains "how to start")
- `tasks.md` - Executable task list with references (guides "execution order")

## Technical Context
**Language/Version**: TypeScript 5.2+ / Node.js 20 LTS (backend), TypeScript/React 18 (frontend)  
**Primary Dependencies**: Fastify (backend API), React 18, PostgreSQL 15+, Prisma ORM, TailwindCSS, Zod validation  
**Storage**: PostgreSQL 15+ con conexiones pool, Redis para cache/sessions, backup automático S3-compatible  
**Testing**: Vitest (unit), Playwright (e2e), Jest (integration), Artillery/k6 (load testing)  
**Target Platform**: Linux server (Docker), navegadores modernos (Chrome 100+, Firefox 100+, Safari 15+)  
**Project Type**: web (fullstack separado: backend API REST + frontend SPA)  
**Performance Goals**: <2s respuesta operaciones críticas, 3000 usuarios concurrentes, 99.5% uptime  
**Constraints**: GDPR compliance, 7 años retención datos, escalación automática 5 días, interfaz móvil responsiva  
**Scale/Scope**: 3000 usuarios activos, ~50 endpoints API, ~20 pantallas principales, arquitectura modular para cambios normativos

## Constitution Check
*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

**Data Integrity Check**: ✅
- PostgreSQL con foreign keys y constraints garantiza integridad referencial
- Prisma ORM para migrations versionadas y schema type-safe
- Soft deletes + audit log para trazabilidad completa de modificaciones
- Backup automático diario con retención 7+ años

**Security Architecture Check**: ✅  
- JWT + refresh tokens con expire configurables
- RBAC con roles Worker/Supervisor/Admin + permisos granulares
- bcrypt para passwords, HTTPS obligatorio, rate limiting
- Sessions Redis con timeout automático, CSRF protection

**Scalability Check**: ✅
- Fastify + cluster mode para 3000+ usuarios concurrentes
- PostgreSQL connection pooling + read replicas para reportes
- Redis cache para queries frecuentes y sesiones
- Índices optimizados para consultas de timesheet y reporting

**TDD Compliance Check**: ✅
- Vitest para lógica crítica: cálculos horas, validaciones, escalaciones
- Playwright e2e para flujos completos usuario→DB
- Artillery para load testing 3000+ usuarios simultáneos
- CI/CD con coverage mínimo 90% en módulos críticos

**Observability Check**: ✅
- Winston structured logging con timestamps ISO + timezone
- Prometheus metrics: response times, active users, DB queries
- Health checks endpoints para monitoring externo
- Audit trail tabla dedicada para compliance y investigaciones

## Project Structure

### Documentation (this feature)
```
specs/[###-feature]/
├── plan.md              # This file (/plan command output)
├── research.md          # Phase 0 output (/plan command)
├── data-model.md        # Phase 1 output (/plan command)
├── quickstart.md        # Phase 1 output (/plan command)
├── contracts/           # Phase 1 output (/plan command)
└── tasks.md             # Phase 2 output (/tasks command - NOT created by /plan)
```

### Source Code (repository root)
```
backend/
├── src/
│   ├── models/           # Prisma schema + generated types
│   ├── services/         # Business logic layer
│   │   ├── auth.service.ts
│   │   ├── timesheet.service.ts
│   │   ├── approval.service.ts
│   │   └── reporting.service.ts
│   ├── controllers/      # HTTP request handlers
│   ├── middleware/       # Auth, validation, logging
│   ├── utils/           # Helpers, validators, formatters
│   └── app.ts           # Fastify server setup
├── tests/
│   ├── unit/            # Service layer tests
│   ├── integration/     # Controller + DB tests
│   └── e2e/             # Full API workflow tests
├── prisma/
│   ├── schema.prisma    # Database schema
│   └── migrations/      # Version controlled DB changes
└── package.json

frontend/
├── src/
│   ├── components/      # Reusable UI components
│   │   ├── common/      # Buttons, forms, modals
│   │   ├── timesheet/   # Clock in/out, history
│   │   ├── approvals/   # Supervisor workflows
│   │   └── admin/       # Admin dashboard components
│   ├── pages/           # Route-level components
│   │   ├── dashboard/   # GitHub-inspired main view
│   │   ├── timesheet/   # Time tracking interfaces
│   │   ├── reports/     # Admin reporting views
│   │   └── settings/    # User/admin configuration
│   ├── services/        # API client, auth, data fetching
│   ├── hooks/           # Custom React hooks
│   ├── utils/           # Date formatting, validation
│   └── types/           # TypeScript definitions
├── tests/
│   ├── components/      # Component unit tests
│   └── e2e/             # Playwright browser tests
└── package.json

docker/
├── docker-compose.yml   # Local development stack
├── Dockerfile.backend   # Production backend image
├── Dockerfile.frontend  # Production frontend image
└── nginx.conf          # Reverse proxy configuration
```

**Structure Decision**: Web application arquitecture elegida por ser una aplicación empresarial que requiere separación clara entre API (backend) y interfaz (frontend). Backend TypeScript/Node.js con Fastify para performance y escalabilidad. Frontend React para mantenibilidad y ecosistema maduro. Estructura modular permite iteración y adaptación a cambios normativos futuros.

## Phase 0: Outline & Research
1. **Extract unknowns from Technical Context** above:
   - For each NEEDS CLARIFICATION → research task
   - For each dependency → best practices task
   - For each integration → patterns task

2. **Generate and dispatch research agents**:
   ```
   For each unknown in Technical Context:
     Task: "Research {unknown} for {feature context}"
   For each technology choice:
     Task: "Find best practices for {tech} in {domain}"
   ```

3. **Consolidate findings** in `research.md` using format:
   - Decision: [what was chosen]
   - Rationale: [why chosen]
   - Alternatives considered: [what else evaluated]

**Output**: research.md with all NEEDS CLARIFICATION resolved

**Reference Documents Created**:
- ✅ `research.md` (188 lines) - Technology stack decisions
  - Lines 1-80: Backend framework, database, ORM choices with rationale
  - Lines 81-130: Authentication patterns (JWT + refresh token)
  - Lines 131-188: Scalability patterns, caching strategy, monitoring approach

## Phase 1: Design & Contracts
*Prerequisites: research.md complete*

1. **Extract entities from feature spec** → `data-model.md`:
   - Entity name, fields, relationships
   - Validation rules from requirements
   - State transitions if applicable
   - **Reference**: `spec.md` lines 89-125 (Key Entities section)

2. **Generate API contracts** from functional requirements:
   - For each user action → endpoint
   - Use standard REST/GraphQL patterns
   - Output OpenAPI/GraphQL schema to `/contracts/`
   - **Reference**: `spec.md` lines 30-88 (Functional Requirements FR-001 to FR-023)

3. **Generate contract tests** from contracts:
   - One test file per endpoint
   - Assert request/response schemas
   - Tests must fail (no implementation yet)
   - **Implementation Pattern**: See `research.md` lines 131-150 (Testing Strategy)

4. **Extract test scenarios** from user stories:
   - Each story → integration test scenario
   - Quickstart test = story validation steps
   - **Reference**: `spec.md` lines 150-200 (Acceptance Scenarios)

5. **Update agent file incrementally** (O(1) operation):
   - Run `.specify/scripts/bash/update-agent-context.sh copilot`
     **IMPORTANT**: Execute it exactly as specified above. Do not add or remove any arguments.
   - If exists: Add only NEW tech from current plan
   - Preserve manual additions between markers
   - Update recent changes (keep last 3)
   - Keep under 150 lines for token efficiency
   - Output to repository root

**Output**: data-model.md, /contracts/*, failing tests, quickstart.md, agent-specific file

**Reference Documents Created**:
- ✅ `data-model.md` (297 lines) - Complete database schema
  - Lines 1-27: Entity relationship diagram (mermaid)
  - Lines 28-52: Users table schema with indexes
  - Lines 53-68: Departments table with hierarchy
  - Lines 69-87: Time entries table with business rules
  - Lines 88-108: Leave requests table
  - Lines 109-142: Approval chain and approval tables
  - Lines 143-165: Work schedules table
  - Lines 166-183: Audit log table
  - Lines 184-297: Business rules, validation rules, and migration strategy

- ✅ `contracts/auth-api.md` - Authentication endpoints
  - POST /auth/login, POST /auth/refresh, POST /auth/logout
  - Request/response schemas with TypeScript interfaces
  
- ✅ `contracts/timesheet-api.md` - Time tracking endpoints
  - POST /timesheet/clock-in, POST /timesheet/clock-out
  - GET /timesheet/entries, GET /timesheet/summary
  
- ✅ `contracts/leave-api.md` - Leave management endpoints
  - POST /leave/request, GET /leave/requests, PUT /leave/requests/:id
  
- ✅ `contracts/approval-api.md` - Approval workflow endpoints
  - GET /approvals/pending, POST /approvals/:id/approve, POST /approvals/:id/reject
  - Escalation logic for 5-day timeout
  
- ✅ `contracts/admin-api.md` - Administrative endpoints
  - GET /admin/reports, GET /admin/users, POST /admin/departments

- ✅ `quickstart.md` (317 lines) - Development environment setup
  - Lines 1-80: Prerequisites and quick setup (Docker, PostgreSQL, Redis)
  - Lines 81-150: Database migrations and seed data
  - Lines 151-250: Development servers and testing
  - Lines 251-317: Troubleshooting and common issues

## Phase 2: Task Planning Approach
*This section describes what the /tasks command will do - DO NOT execute during /plan*

**Task Generation Strategy**:
- Load `.specify/templates/tasks-template.md` as base
- Generate tasks from Phase 1 design docs (contracts, data model, quickstart)
- Each contract → contract test task [P]
- Each entity → model creation task [P] 
- Each user story → integration test task
- Implementation tasks to make tests pass

**Ordering Strategy**:
- TDD order: Tests before implementation 
- Dependency order: Models before services before UI
- Mark [P] for parallel execution (independent files)

**Document References for Task Generation**:

**Setup Tasks** (T001-T007):
- Source: `plan.md` lines 99-142 (Project Structure section)
- Source: `quickstart.md` lines 1-80 (Prerequisites and Docker setup)
- Source: `research.md` lines 1-40 (Technology stack decisions)

**Contract Test Tasks** (T008-T012):
- Source: `contracts/auth-api.md` → T008 (auth contract tests)
- Source: `contracts/timesheet-api.md` → T009 (timesheet contract tests)
- Source: `contracts/leave-api.md` → T010 (leave contract tests)
- Source: `contracts/approval-api.md` → T011 (approval contract tests)
- Source: `contracts/admin-api.md` → T012 (admin contract tests)
- Pattern: `research.md` lines 131-150 (testing strategy)

**Integration Test Tasks** (T013-T017):
- Source: `spec.md` lines 150-200 (Acceptance Scenarios AS-001 to AS-005)
- Each acceptance scenario → one integration test file
- Must cover end-to-end user flows

**Model Tasks** (T018-T024):
- Source: `data-model.md` lines 28-183 (all table schemas)
- T018: Users model (lines 28-52)
- T019: Departments model (lines 53-68)
- T020: TimeEntry model (lines 69-87)
- T021: LeaveRequest model (lines 88-108)
- T022: Approval models (lines 109-142)
- T023: WorkSchedule model (lines 143-165)
- T024: AuditLog model (lines 166-183)
- Implementation: Translate SQL schemas to Prisma schema

**Service Tasks** (T025-T030):
- Source: `contracts/*.md` for endpoint logic
- Source: `data-model.md` lines 184-220 (business rules)
- T025: AuthService → `contracts/auth-api.md` + JWT pattern from `research.md`
- T026: TimesheetService → `contracts/timesheet-api.md` + validation rules
- T027: LeaveService → `contracts/leave-api.md` + approval workflow
- T028: ApprovalService → `contracts/approval-api.md` + 5-day escalation logic
- T029: ReportingService → `contracts/admin-api.md` + query optimization
- T030: AuditService → `data-model.md` audit log + observability patterns

**Controller Tasks** (T031-T035):
- Source: Corresponding `contracts/*.md` files
- Pattern: Map HTTP requests to service calls
- T031: AuthController → `contracts/auth-api.md`
- T032: TimesheetController → `contracts/timesheet-api.md`
- T033: LeaveController → `contracts/leave-api.md`
- T034: ApprovalController → `contracts/approval-api.md`
- T035: AdminController → `contracts/admin-api.md`

**Infrastructure Tasks** (T036-T042):
- T036: Database setup → `quickstart.md` lines 30-80
- T037: Redis setup → `research.md` caching strategy + `quickstart.md`
- T038: Auth middleware → `research.md` JWT pattern
- T039: RBAC middleware → `research.md` lines 50-80 (RBAC pattern)
- T040: Validation middleware → `research.md` Zod validation approach
- T041: Error handling → `contracts/*.md` error response formats
- T042: Logging → Constitution observability principle

**Frontend Tasks** (T043-T045):
- T043: Auth hooks → `contracts/auth-api.md`
- T044: API client → All `contracts/*.md` files
- T045: Dashboard layout → `spec.md` lines 1-20 (GitHub-inspired UI requirement)

**Estimated Output**: 45 numbered, ordered tasks in tasks.md

**IMPORTANT**: This phase is executed by the /tasks command, NOT by /plan

## Phase 3+: Future Implementation
*These phases are beyond the scope of the /plan command*

**Phase 3**: Task execution (/tasks command creates tasks.md)  
**Phase 4**: Implementation (execute tasks.md following constitutional principles)  
**Phase 5**: Validation (run tests, execute quickstart.md, performance validation)




## Complexity Tracking
*No constitutional violations identified - all principles satisfied*

**Architecture Justification**:
- Modern TypeScript stack chosen for long-term maintainability and regulatory adaptability
- Modular design allows iterative improvements and compliance updates
- Proven enterprise technologies (PostgreSQL, Redis, React) reduce maintenance risk

## Progress Tracking  
*This checklist is updated during execution flow*

**Phase Status**:
- [x] Phase 0: Research complete (/plan command) ✅ 2025-09-27
- [x] Phase 1: Design complete (/plan command) ✅ 2025-09-27
- [x] Phase 2: Task planning complete (/plan command - describe approach only) ✅ 2025-09-27
- [ ] Phase 3: Tasks generated (/tasks command) 
- [ ] Phase 4: Implementation complete
- [ ] Phase 5: Validation passed

**Gate Status**:
- [x] Initial Constitution Check: PASS ✅ All principles satisfied
- [x] Post-Design Constitution Check: PASS ✅ Architecture aligns with constitution
- [x] All NEEDS CLARIFICATION resolved ✅ Approval chain clarified (max 3 levels, 5-day escalation)
- [x] Complexity deviations documented ✅ No deviations identified

**Generated Artifacts**:
- [x] research.md: Technology decisions and patterns analysis
- [x] data-model.md: Complete database schema and entity relationships
- [x] contracts/: 5 API contract files (auth, timesheet, leave, approval, admin)
- [x] quickstart.md: 15-minute development environment setup

---

## 🗺️ Quick Reference Map

**For Implementers**: Use this map to quickly find where specific information lives across design documents.

### Authentication & Authorization
- **JWT Implementation**: `research.md` lines 40-65
- **RBAC Pattern**: `research.md` lines 50-80
- **Login/Logout Endpoints**: `contracts/auth-api.md`
- **User Model**: `data-model.md` lines 28-52
- **Auth Middleware**: Referenced in Phase 2 → T038

### Time Tracking Core
- **Clock In/Out Logic**: `contracts/timesheet-api.md` + `data-model.md` lines 184-192
- **TimeEntry Model**: `data-model.md` lines 69-87
- **Validation Rules**: `spec.md` FR-001 to FR-005 + `data-model.md` lines 184-192
- **Business Rules**: Sequential clock in/out, timestamp validation, location capture
- **Service Implementation**: Referenced in Phase 2 → T026

### Approval Workflow
- **3-Level Hierarchy**: `spec.md` FR-008 + `data-model.md` lines 109-142
- **5-Day Escalation**: `spec.md` FR-009 + `contracts/approval-api.md`
- **Approval Models**: `data-model.md` lines 109-142 (ApprovalChain + Approval tables)
- **Workflow Endpoints**: `contracts/approval-api.md`
- **Service Implementation**: Referenced in Phase 2 → T028

### Leave Management
- **Leave Types**: `spec.md` FR-011 + `data-model.md` lines 88-108
- **Request/Approval Flow**: `contracts/leave-api.md`
- **Balance Calculation**: `data-model.md` lines 194-201 (business rules)
- **Service Implementation**: Referenced in Phase 2 → T027

### Reporting & Admin
- **Report Types**: `spec.md` FR-018 to FR-020
- **Admin Endpoints**: `contracts/admin-api.md`
- **Query Optimization**: `research.md` lines 81-110 (database optimization)
- **Department Hierarchy**: `data-model.md` lines 53-68
- **Service Implementation**: Referenced in Phase 2 → T029

### Frontend UI
- **GitHub-Inspired Design**: `spec.md` lines 1-20 (UI requirement)
- **Dashboard Layout**: Referenced in Phase 2 → T045
- **Component Structure**: `plan.md` lines 116-129 (frontend directory)
- **API Integration**: All `contracts/*.md` files

### Infrastructure
- **Database Setup**: `quickstart.md` lines 30-80 + `data-model.md` migration strategy
- **Redis Caching**: `research.md` lines 81-110 + `quickstart.md`
- **Docker Configuration**: `quickstart.md` lines 15-30
- **Logging Strategy**: Constitution observability principle + `research.md` lines 151-188

### Testing Strategy
- **TDD Approach**: Constitution TDD principle + `research.md` lines 131-150
- **Contract Tests**: `contracts/*.md` → generate test assertions
- **Integration Tests**: `spec.md` lines 150-200 (Acceptance Scenarios)
- **Load Testing**: `research.md` performance targets

### Common Implementation Patterns

**Pattern 1: Creating a New Endpoint**
1. Find requirement in `spec.md` (FR-XXX)
2. Check contract specification in `contracts/[module]-api.md`
3. Review business rules in `data-model.md` lines 184-220
4. Implement service logic (services/[module].service.ts)
5. Create controller mapping (controllers/[module].controller.ts)
6. Write contract test based on `contracts/[module]-api.md`

**Pattern 2: Adding a New Database Entity**
1. Define schema in `data-model.md` (SQL format with constraints)
2. Translate to Prisma schema in `backend/prisma/schema.prisma`
3. Add relationships to existing models
4. Create migration: `npx prisma migrate dev`
5. Update seed data if needed
6. Add indexes for query performance

**Pattern 3: Implementing Business Rules**
1. Find requirement in `spec.md` (FR-XXX)
2. Read detailed rules in `data-model.md` lines 184-220
3. Check related constraints in `data-model.md` table definitions
4. Implement validation in service layer
5. Add error responses per `contracts/*.md` error formats
6. Write unit tests for edge cases

---
*Based on Constitution v1.0.0 - See `.specify/memory/constitution.md`*
