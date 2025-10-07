# Data Model: Sistema de Control Horario Empresarial

**Phase 1 Design** - Database schema and entity relationships

## Core Entities Overview

```mermaid
erDiagram
    User ||--o{ TimeEntry : creates
    User ||--o{ LeaveRequest : submits
    User ||--o{ ApprovalChain : approves
    User }|--|| Department : belongs_to
    User }|--o| User : reports_to
    
    TimeEntry ||--o{ Approval : requires
    LeaveRequest ||--o{ Approval : requires
    
    ApprovalChain ||--|| User : approver
    ApprovalChain ||--|| Department : for_department
    
    AuditLog }|--|| User : actor
    
    Department ||--o{ WorkSchedule : has
    Department ||--o{ User : contains
```

## Database Schema (PostgreSQL)

### Users Table
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id VARCHAR(20) UNIQUE NOT NULL, -- Company employee number
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255), -- NULL if SSO-only
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  role user_role NOT NULL DEFAULT 'worker',
  department_id UUID REFERENCES departments(id),
  supervisor_id UUID REFERENCES users(id), -- Direct manager
  is_active BOOLEAN DEFAULT true,
  timezone VARCHAR(50) DEFAULT 'UTC',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  last_login_at TIMESTAMPTZ,
  
  -- Indexes for performance
  CONSTRAINT valid_email CHECK (email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$')
);

CREATE TYPE user_role AS ENUM ('worker', 'supervisor', 'hr_admin', 'system_admin');
CREATE INDEX idx_users_department ON users(department_id);
CREATE INDEX idx_users_supervisor ON users(supervisor_id);
CREATE INDEX idx_users_active ON users(is_active) WHERE is_active = true;
```

### Departments Table
```sql
CREATE TABLE departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  code VARCHAR(10) UNIQUE NOT NULL, -- HR, IT, SALES, etc.
  parent_department_id UUID REFERENCES departments(id),
  cost_center VARCHAR(20),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT dept_hierarchy CHECK (parent_department_id != id)
);

CREATE INDEX idx_departments_parent ON departments(parent_department_id);
CREATE INDEX idx_departments_active ON departments(is_active) WHERE is_active = true;
```

### Time Entries Table
```sql
CREATE TABLE time_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  entry_type entry_type NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL,
  location JSONB, -- { "ip": "192.168.1.1", "lat": 40.7128, "lng": -74.0060 }
  notes TEXT,
  status entry_status DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Business rules
  CONSTRAINT valid_timestamp CHECK (timestamp <= NOW() + INTERVAL '1 hour')
);

CREATE TYPE entry_type AS ENUM ('clock_in', 'clock_out', 'break_start', 'break_end');
CREATE TYPE entry_status AS ENUM ('pending', 'approved', 'rejected', 'auto_approved');

-- Critical indexes for performance
CREATE INDEX idx_time_entries_user_date ON time_entries(user_id, DATE(timestamp));
CREATE INDEX idx_time_entries_pending ON time_entries(status) WHERE status = 'pending';
CREATE INDEX idx_time_entries_timestamp ON time_entries(timestamp DESC);
```

### Leave Requests Table
```sql
CREATE TABLE leave_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  leave_type leave_type NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  hours_requested NUMERIC(5,2), -- For partial day requests
  reason TEXT,
  status request_status DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Business validation
  CONSTRAINT valid_date_range CHECK (end_date >= start_date),
  CONSTRAINT valid_hours CHECK (hours_requested IS NULL OR hours_requested BETWEEN 0.5 AND 24)
);

CREATE TYPE leave_type AS ENUM ('vacation', 'sick', 'personal', 'bereavement', 'jury_duty', 'other');
CREATE TYPE request_status AS ENUM ('pending', 'approved', 'rejected', 'cancelled');

CREATE INDEX idx_leave_requests_user ON leave_requests(user_id);
CREATE INDEX idx_leave_requests_dates ON leave_requests(start_date, end_date);
CREATE INDEX idx_leave_requests_pending ON leave_requests(status) WHERE status = 'pending';
```

### Approval Chains Table
```sql
CREATE TABLE approval_chains (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id UUID REFERENCES departments(id),
  approver_id UUID NOT NULL REFERENCES users(id),
  level INTEGER NOT NULL, -- 1, 2, 3 (max 3 levels per constitution)
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(department_id, approver_id, level),
  CONSTRAINT max_approval_levels CHECK (level BETWEEN 1 AND 3)
);

CREATE INDEX idx_approval_chains_dept ON approval_chains(department_id, level);
```

### Approvals Table
```sql
CREATE TABLE approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL, -- Can reference time_entries OR leave_requests
  request_type approval_request_type NOT NULL,
  approver_id UUID NOT NULL REFERENCES users(id),
  approval_level INTEGER NOT NULL,
  status approval_status DEFAULT 'pending',
  decision_reason TEXT,
  decided_at TIMESTAMPTZ,
  escalated_at TIMESTAMPTZ, -- Auto-escalation after 5 days
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  CONSTRAINT valid_approval_level CHECK (approval_level BETWEEN 1 AND 3)
);

CREATE TYPE approval_request_type AS ENUM ('time_entry', 'leave_request');
CREATE TYPE approval_status AS ENUM ('pending', 'approved', 'rejected', 'escalated');

-- Performance indexes
CREATE INDEX idx_approvals_pending ON approvals(status, created_at) WHERE status = 'pending';
CREATE INDEX idx_approvals_approver ON approvals(approver_id, status);
CREATE INDEX idx_approvals_request ON approvals(request_id, request_type);
```

### Work Schedules Table
```sql
CREATE TABLE work_schedules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id UUID REFERENCES departments(id),
  name VARCHAR(100) NOT NULL, -- "Standard 9-5", "Flexible Hours", "Shift Work"
  monday_start TIME,
  monday_end TIME,
  tuesday_start TIME,
  tuesday_end TIME,
  wednesday_start TIME,
  wednesday_end TIME,
  thursday_start TIME,
  thursday_end TIME,
  friday_start TIME,
  friday_end TIME,
  saturday_start TIME,
  saturday_end TIME,
  sunday_start TIME,
  sunday_end TIME,
  break_duration_minutes INTEGER DEFAULT 60,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Audit Log Table
```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type VARCHAR(50) NOT NULL, -- 'user', 'time_entry', 'leave_request', etc.
  entity_id UUID NOT NULL,
  action VARCHAR(20) NOT NULL, -- 'created', 'updated', 'deleted', 'approved'
  actor_id UUID REFERENCES users(id),
  timestamp TIMESTAMPTZ DEFAULT NOW(),
  ip_address INET,
  user_agent TEXT,
  old_values JSONB,
  new_values JSONB,
  metadata JSONB,
  
  -- Immutable audit trail
  CONSTRAINT immutable_audit CHECK (false) DEFERRABLE INITIALLY DEFERRED
);

-- Partition by month for better performance
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_actor ON audit_logs(actor_id, timestamp DESC);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp DESC);
```

## Entity Relationships & Business Rules

### User Hierarchy
- **Supervisor Chain**: User → Supervisor → Department Head → HR Admin
- **Department Structure**: Hierarchical departments with cost centers
- **Role Permissions**: Escalating privileges (Worker < Supervisor < HR Admin < System Admin)

### Time Tracking Rules
1. **Clock In/Out**: Must be sequential (can't clock out without clock in)
2. **Break Tracking**: Optional but recommended for compliance
3. **Overtime**: Automatic calculation based on work schedule
4. **Auto-Approval**: Simple clock in/out auto-approved, special requests need approval

### Approval Workflow
1. **Level 1**: Direct supervisor approval
2. **Level 2**: Department head approval (if needed)
3. **Level 3**: HR admin approval (for special cases)
4. **Auto-Escalation**: 5 days without response → escalate to next level
5. **Final Approval**: HR admin can override any approval

### Data Integrity Rules
- **Immutable Entries**: Time entries cannot be deleted, only marked as corrected
- **Audit Trail**: Every change logged with actor, timestamp, and reason
- **Referential Integrity**: Foreign keys enforce valid relationships
- **Business Validation**: Check constraints ensure data validity

## Performance Considerations

### Indexing Strategy
```sql
-- Critical performance indexes
CREATE INDEX CONCURRENTLY idx_time_entries_reporting 
  ON time_entries(user_id, timestamp) 
  WHERE status = 'approved';

CREATE INDEX CONCURRENTLY idx_monthly_reports 
  ON time_entries(DATE_TRUNC('month', timestamp), user_id);

CREATE INDEX CONCURRENTLY idx_pending_approvals 
  ON approvals(approver_id, created_at) 
  WHERE status = 'pending';
```

### Query Optimization Patterns
- **Pagination**: All list queries use cursor-based pagination
- **Date Ranges**: Always include date constraints for time-based queries
- **Aggregations**: Pre-computed monthly/weekly summaries for reports
- **Caching**: Frequently accessed lookup data cached in Redis

### Data Archival Strategy
```sql
-- Partition time_entries by month
CREATE TABLE time_entries_y2025m01 PARTITION OF time_entries
  FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');

-- Automated archival after 2 years (active) → 7 years (archive) → deletion
```

## Data Migration & Evolution

### Schema Versioning
- **Prisma Migrations**: Version-controlled database changes
- **Rollback Strategy**: Every migration includes rollback script
- **Zero-Downtime**: Use feature flags for schema changes

### Regulatory Adaptation
- **Flexible Schema**: JSONB fields for country-specific requirements
- **Configuration Tables**: Dynamic business rules without code changes
- **Extension Points**: Plugin architecture for new compliance features

---

## Next Steps

1. **API Contracts**: Define REST endpoints and GraphQL schema
2. **Validation Rules**: Implement Zod schemas for runtime validation  
3. **Business Logic**: Service layer implementation with TypeScript
4. **Security Model**: JWT token structure and permission system