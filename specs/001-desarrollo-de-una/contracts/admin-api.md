# Admin & Reporting API Contracts

## 📋 Implementation Context

**Related Documents**:
- `spec.md` FR-018 to FR-023: Administrative and reporting requirements
- `data-model.md` lines 28-52: Users table (employee management)
- `data-model.md` lines 53-68: Departments table (hierarchy)
- `data-model.md` lines 166-183: AuditLog table (compliance)
- `research.md` lines 81-110: Database optimization for reporting queries
- `research.md` lines 151-188: Monitoring and observability patterns

**Business Rules to Implement**:
1. Real-time dashboard updates every 30 seconds (WebSocket or polling)
2. Reports must respect RBAC (supervisors see only their department)
3. Overtime calculation: hours worked > scheduled hours per day
4. Late arrival: clock in > scheduled start + grace period (typically 15 min)
5. Audit trail: record all admin actions (user create/update/delete, policy changes)

**Performance Considerations**:
- Use read replica for heavy reporting queries
- Cache dashboard aggregate data in Redis (30-second TTL)
- Paginate large result sets (default 50, max 500 items)
- Optimize queries with proper indexes on timestamp, department_id, status

**Report Types to Support**:
- **Attendance Report**: Daily/weekly/monthly presence by department
- **Overtime Report**: Hours breakdown by employee/department
- **Leave Balance Report**: Current balances and projections
- **Audit Report**: System activity log for compliance (GDPR, labor laws)
- **Performance Report**: Average response times, error rates, user activity

**Export Formats**:
- CSV: For Excel compatibility (HR teams)
- PDF: For official documentation (labor inspections)
- JSON: For system integrations
- Include metadata: report_date, generated_by, filters_applied

**Access Control**:
- `hr_admin`: Can view all reports, all departments
- `supervisor`: Can view reports for assigned department only
- `system_admin`: Full access + system performance metrics
- `worker`: Cannot access admin endpoints (403 Forbidden)

---

## GET /admin/dashboard
**Purpose**: Real-time administrative dashboard data

### Response Success (200)
```typescript
interface AdminDashboardResponse {
  success: true;
  data: {
    real_time: {
      employees_present: number;
      employees_on_break: number;
      employees_out: number;
      pending_approvals: number;
      system_alerts: SystemAlert[];
    };
    today: {
      total_clock_ins: number;
      late_arrivals: number;
      early_departures: number;
      overtime_hours: number;
      leave_requests_submitted: number;
    };
    trends: {
      attendance_rate_7day: number;    // Percentage
      average_hours_per_day: number;
      overtime_trend: 'increasing' | 'decreasing' | 'stable';
      top_departments_overtime: {
        department: string;
        hours: number;
      }[];
    };
    alerts: {
      employees_missing_clockout: UserInfo[];
      approvals_overdue: number;       // > 5 days pending
      system_performance: {
        response_time_ms: number;
        error_rate: number;
        active_sessions: number;
      };
    };
  };
}

interface SystemAlert {
  id: string;
  type: 'warning' | 'error' | 'info';
  message: string;
  details?: Record<string, unknown>;
  created_at: string;
  acknowledged: boolean;
}
```

---

## GET /admin/reports/attendance
**Purpose**: Generate attendance reports with filtering

### Query Parameters
```typescript
interface AttendanceReportQuery {
  start_date: string;           // ISO date (required)
  end_date: string;             // ISO date (required)
  department_ids?: string[];    // Filter by departments
  user_ids?: string[];          // Filter by specific users
  format?: 'json' | 'csv' | 'pdf' | 'excel';
  include_details?: boolean;    // Include individual entries (default: false)
  timezone?: string;            // Report timezone (default: company timezone)
}
```

### Response Success (200) - JSON Format
```typescript
interface AttendanceReportResponse {
  success: true;
  data: {
    report_metadata: {
      generated_at: string;
      period: {
        start_date: string;
        end_date: string;
      };
      filters: {
        departments: DepartmentInfo[];
        users: UserInfo[];
      };
      total_records: number;
    };
    summary: {
      total_employees: number;
      average_attendance_rate: number;
      total_hours_worked: number;
      total_overtime_hours: number;
      days_in_period: number;
    };
    by_department: {
      department: DepartmentInfo;
      employees_count: number;
      attendance_rate: number;
      total_hours: number;
      average_hours_per_employee: number;
      overtime_hours: number;
    }[];
    by_employee: AttendanceEmployeeRecord[];
  };
}

interface AttendanceEmployeeRecord {
  user: UserInfo & {
    department: DepartmentInfo;
    work_schedule: string;
  };
  statistics: {
    days_worked: number;
    days_absent: number;
    attendance_rate: number;
    total_hours: number;
    regular_hours: number;
    overtime_hours: number;
    late_arrivals: number;
    early_departures: number;
  };
  daily_records?: {
    date: string;
    clock_in?: string;
    clock_out?: string;
    hours: number;
    status: 'present' | 'absent' | 'partial' | 'leave';
    notes?: string;
  }[];
}
```

---

## GET /admin/reports/payroll
**Purpose**: Generate payroll-ready reports

### Query Parameters
```typescript
interface PayrollReportQuery {
  pay_period_start: string;     // ISO date (required)
  pay_period_end: string;       // ISO date (required)
  department_ids?: string[];
  employee_types?: ('full_time' | 'part_time' | 'contractor')[];
  format?: 'json' | 'csv' | 'excel';
  include_audit_trail?: boolean;
}
```

### Response Success (200)
```typescript
interface PayrollReportResponse {
  success: true;
  data: {
    pay_period: {
      start_date: string;
      end_date: string;
      total_days: number;
      business_days: number;
    };
    summary: {
      total_employees: number;
      total_regular_hours: number;
      total_overtime_hours: number;
      total_holiday_hours: number;
      total_sick_hours: number;
      total_vacation_hours: number;
    };
    employee_records: PayrollEmployeeRecord[];
    audit_summary: {
      entries_auto_approved: number;
      entries_manually_approved: number;
      corrections_applied: number;
      disputes_pending: number;
    };
  };
}

interface PayrollEmployeeRecord {
  employee: {
    id: string;
    employee_id: string;
    name: string;
    department: string;
    position: string;
    hire_date: string;
    employment_type: 'full_time' | 'part_time' | 'contractor';
  };
  hours: {
    regular_hours: number;
    overtime_hours: number;
    double_time_hours: number;    // If applicable
    holiday_hours: number;
    sick_hours_used: number;
    vacation_hours_used: number;
    unpaid_leave_hours: number;
  };
  attendance: {
    days_worked: number;
    days_absent: number;
    tardiness_incidents: number;
  };
  approvals: {
    pending_entries: number;
    corrected_entries: number;
  };
}
```

---

## GET /admin/users/:id/timeline
**Purpose**: Get complete audit timeline for specific user

### Query Parameters
```typescript
interface UserTimelineQuery {
  start_date?: string;          // Default: 90 days ago
  end_date?: string;            // Default: today
  include_system_events?: boolean; // Include login/logout events
}
```

### Response Success (200)
```typescript
interface UserTimelineResponse {
  success: true;
  data: {
    user: UserInfo & {
      employment_details: {
        hire_date: string;
        department_history: {
          department: DepartmentInfo;
          start_date: string;
          end_date?: string;
        }[];
        role_history: {
          role: string;
          start_date: string;
          end_date?: string;
        }[];
      };
    };
    timeline: TimelineEvent[];
    statistics: {
      total_entries: number;
      corrections_made: number;
      approvals_received: number;
      leave_requests: number;
      disciplinary_actions: number;
    };
  };
}

interface TimelineEvent {
  id: string;
  type: 'time_entry' | 'leave_request' | 'correction' | 'approval' | 'system' | 'disciplinary';
  timestamp: string;
  description: string;
  actor?: UserInfo;             // Who performed the action
  details: Record<string, unknown>;
  severity: 'info' | 'warning' | 'critical';
  tags: string[];              // ['attendance', 'overtime', 'correction', etc.]
}
```

---

## POST /admin/incidents/create
**Purpose**: Create incident record for employee issue

### Request
```typescript
interface IncidentCreateRequest {
  employee_id: string;
  incident_type: 'attendance' | 'policy_violation' | 'system_error' | 'dispute' | 'other';
  severity: 'low' | 'medium' | 'high' | 'critical';
  title: string;
  description: string;
  related_entries?: string[];   // Time entry IDs if relevant
  witnesses?: string[];         // User IDs of witnesses
  evidence_files?: string[];    // File upload IDs
  action_taken?: string;
  follow_up_required?: boolean;
}
```

### Response Success (201)
```typescript
interface IncidentCreateResponse {
  success: true;
  data: {
    incident: {
      id: string;
      employee: UserInfo;
      incident_type: string;
      severity: string;
      title: string;
      description: string;
      status: 'open' | 'investigating' | 'resolved' | 'closed';
      created_by: UserInfo;
      created_at: string;
      case_number: string;      // Auto-generated unique identifier
    };
    notifications: {
      hr_team: boolean;
      supervisor: boolean;
      employee: boolean;
    };
  };
}
```

---

## GET /admin/system/health
**Purpose**: System health and performance metrics

### Response Success (200)
```typescript
interface SystemHealthResponse {
  success: true;
  data: {
    overall_status: 'healthy' | 'degraded' | 'down';
    components: {
      database: {
        status: 'healthy' | 'degraded' | 'down';
        response_time_ms: number;
        active_connections: number;
        max_connections: number;
      };
      redis: {
        status: 'healthy' | 'degraded' | 'down';
        memory_usage_mb: number;
        active_sessions: number;
      };
      api: {
        status: 'healthy' | 'degraded' | 'down';
        average_response_time_ms: number;
        requests_per_minute: number;
        error_rate: number;
      };
    };
    performance: {
      active_users: number;
      peak_concurrent_users_today: number;
      total_requests_today: number;
      cache_hit_rate: number;
    };
    alerts: SystemAlert[];
  };
}
```