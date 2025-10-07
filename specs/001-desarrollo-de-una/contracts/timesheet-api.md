# Time Tracking API Contracts

## 📋 Implementation Context

**Related Documents**:
- `spec.md` FR-001 to FR-005: Business requirements for time tracking
- `data-model.md` lines 69-87: TimeEntry table schema and constraints
- `data-model.md` lines 184-192: Time tracking business rules (sequential clock in/out)
- `research.md` lines 40-65: Authentication pattern (JWT bearer tokens required)

**Business Rules to Implement**:
1. Must clock in before clocking out (sequential validation)
2. Cannot have multiple active clock-ins
3. Timestamp cannot be more than 1 hour in the future
4. Simple clock in/out are auto-approved (status: 'auto_approved')
5. Corrections or manual entries require supervisor approval (status: 'pending')

**Database Constraints**:
- TimeEntry.timestamp has CHECK constraint: `<= NOW() + INTERVAL '1 hour'`
- TimeEntry.user_id must reference valid Users.id
- Index on (user_id, timestamp) for efficient queries

---

## POST /timesheet/clock-in
**Purpose**: Record employee clock-in entry

### Request
```typescript
interface ClockInRequest {
  timestamp?: string;             // ISO timestamp, default: now
  location?: {
    ip?: string;                 // Client IP for audit
    coordinates?: {              // GPS if mobile
      latitude: number;
      longitude: number;
    };
  };
  notes?: string;                // Optional notes (max 500 chars)
}
```

### Response Success (201)
```typescript
interface ClockInResponse {
  success: true;
  data: {
    entry: {
      id: string;
      type: 'clock_in';
      timestamp: string;          // ISO timestamp
      status: 'auto_approved' | 'pending';
      location: Record<string, unknown>;
      notes?: string;
    };
    summary: {
      is_clocked_in: true;
      last_entry_type: 'clock_in';
      today_hours: number;        // Hours worked today so far
      week_hours: number;         // Hours worked this week
    };
  };
}
```

### Response Error (400)
```typescript
interface ClockInError {
  success: false;
  error: {
    code: 'ALREADY_CLOCKED_IN' | 'FUTURE_TIMESTAMP' | 'INVALID_LOCATION';
    message: string;
    details?: {
      last_entry?: {
        id: string;
        type: string;
        timestamp: string;
      };
    };
  };
}
```

---

## POST /timesheet/clock-out
**Purpose**: Record employee clock-out entry

### Request
```typescript
interface ClockOutRequest {
  timestamp?: string;
  location?: LocationData;
  notes?: string;
  break_duration?: number;        // Minutes of break time to deduct
}
```

### Response Success (201)
```typescript
interface ClockOutResponse {
  success: true;
  data: {
    entry: TimeEntry;
    summary: {
      is_clocked_in: false;
      session_duration: number;   // Minutes worked this session
      today_hours: number;
      week_hours: number;
      overtime_hours?: number;    // If applicable
    };
  };
}
```

---

## GET /timesheet/entries
**Purpose**: Get user's time entries with filtering and pagination

### Query Parameters
```typescript
interface TimeEntriesQuery {
  start_date?: string;           // ISO date, default: 30 days ago
  end_date?: string;             // ISO date, default: today
  status?: 'pending' | 'approved' | 'rejected' | 'all';
  limit?: number;                // Default: 50, max: 100
  cursor?: string;               // Pagination cursor
}
```

### Response Success (200)
```typescript
interface TimeEntriesResponse {
  success: true;
  data: {
    entries: TimeEntry[];
    pagination: {
      has_next: boolean;
      next_cursor?: string;
      total_count: number;
    };
    summary: {
      total_hours: number;
      approved_hours: number;
      pending_hours: number;
      overtime_hours: number;
    };
  };
}

interface TimeEntry {
  id: string;
  type: 'clock_in' | 'clock_out' | 'break_start' | 'break_end';
  timestamp: string;
  status: 'pending' | 'approved' | 'rejected' | 'auto_approved';
  location?: Record<string, unknown>;
  notes?: string;
  created_at: string;
  approved_by?: {
    id: string;
    name: string;
    approved_at: string;
  };
}
```

---

## GET /timesheet/status
**Purpose**: Get current time tracking status for user

### Response Success (200)
```typescript
interface TimeStatusResponse {
  success: true;
  data: {
    current_status: 'clocked_out' | 'clocked_in' | 'on_break';
    last_entry?: TimeEntry;
    today: {
      clock_in_time?: string;
      total_hours: number;
      break_minutes: number;
      overtime_hours: number;
    };
    week: {
      total_hours: number;
      days_worked: number;
      overtime_hours: number;
    };
    pending_approvals: number;    // Count of entries awaiting approval
  };
}
```

---

## POST /timesheet/correction
**Purpose**: Request correction for incorrect time entry

### Request
```typescript
interface CorrectionRequest {
  entry_id: string;              // ID of entry to correct
  corrected_timestamp: string;   // New timestamp
  reason: string;                // Required justification
}
```

### Response Success (201)
```typescript
interface CorrectionResponse {
  success: true;
  data: {
    correction_request: {
      id: string;
      original_entry_id: string;
      corrected_timestamp: string;
      reason: string;
      status: 'pending';
      created_at: string;
    };
    message: 'Correction request submitted for approval';
  };
}
```

---

## GET /timesheet/dashboard
**Purpose**: GitHub-inspired dashboard data for user

### Response Success (200)
```typescript
interface DashboardResponse {
  success: true;
  data: {
    activity: {
      current_streak: number;      // Days with perfect attendance
      this_month: {
        days_worked: number;
        total_hours: number;
        average_daily_hours: number;
        punctuality_score: number; // 0-100 based on on-time arrivals
      };
      recent_entries: TimeEntry[]; // Last 10 entries
    };
    upcoming: {
      approved_leave: LeaveRequest[];
      pending_requests: number;
    };
    contributions: {
      // GitHub-style contribution calendar
      daily_hours: Array<{
        date: string;              // YYYY-MM-DD
        hours: number;
        level: 0 | 1 | 2 | 3 | 4; // Intensity level for visualization
      }>;
    };
    notifications: {
      pending_approvals: number;
      system_messages: SystemMessage[];
    };
  };
}
```