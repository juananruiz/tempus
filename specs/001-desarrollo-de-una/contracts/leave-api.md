# Leave Requests API Contracts

## 📋 Implementation Context

**Related Documents**:
- `spec.md` FR-011 to FR-013: Leave management requirements
- `data-model.md` lines 88-108: LeaveRequest table schema
- `data-model.md` lines 194-201: Leave approval workflow rules
- `data-model.md` lines 143-165: WorkSchedule for business days calculation

**Business Rules to Implement**:
1. Leave requests must go through approval chain (same as timesheet approvals)
2. Cannot request leave in the past (start_date >= today)
3. Cannot overlap with existing approved/pending leave
4. Must have sufficient balance for vacation/personal leave types
5. Sick leave and bereavement may not require pre-approval (configurable)
6. Calculate total_days excluding weekends and holidays (use WorkSchedule)

**Balance Calculation Logic**:
- Annual allocation: Worker.vacation_days_per_year (typically 15-30 days)
- Used days: SUM(approved leave requests for current year)
- Pending days: SUM(pending leave requests)
- Available = Annual - Used - Pending

**Leave Type Rules**:
- `vacation`: Requires advance notice (7 days), requires balance
- `sick`: May require medical certificate if > 3 consecutive days
- `personal`: Limited days per year (typically 3-5)
- `bereavement`: Auto-approved up to policy limit (typically 3-5 days)
- `jury_duty`: Requires documentation, unlimited (legal requirement)

**Approval Chain**:
- Uses same ApprovalChain and Approval tables as timesheet
- 5-day escalation rule applies
- HR can override any leave decision

---

## POST /leave/requests
**Purpose**: Submit new leave request (vacation, sick days, etc.)

### Request
```typescript
interface LeaveRequestCreate {
  leave_type: 'vacation' | 'sick' | 'personal' | 'bereavement' | 'jury_duty' | 'other';
  start_date: string;            // ISO date (YYYY-MM-DD)
  end_date: string;              // ISO date (YYYY-MM-DD)
  hours_requested?: number;      // For partial day requests (0.5-24)
  reason: string;                // Required justification
  attachments?: string[];        // File upload IDs (medical certificates, etc.)
}
```

### Response Success (201)
```typescript
interface LeaveRequestResponse {
  success: true;
  data: {
    request: {
      id: string;
      leave_type: string;
      start_date: string;
      end_date: string;
      hours_requested?: number;
      reason: string;
      status: 'pending';
      created_at: string;
      total_days: number;         // Business days affected
      approval_chain: {
        level: number;
        approver: {
          id: string;
          name: string;
        };
        status: 'pending' | 'approved' | 'rejected';
      }[];
    };
    balance: {
      available_days: number;     // Remaining vacation/personal days
      used_days: number;         // Days used this year
      pending_days: number;      // Days in pending requests
    };
  };
}
```

### Response Error (400)
```typescript
interface LeaveRequestError {
  success: false;
  error: {
    code: 'INSUFFICIENT_BALANCE' | 'INVALID_DATE_RANGE' | 'OVERLAPPING_REQUEST' | 'PAST_DATE';
    message: string;
    details?: {
      available_days?: number;
      conflicting_request_id?: string;
    };
  };
}
```

---

## GET /leave/requests
**Purpose**: Get user's leave requests with filtering

### Query Parameters
```typescript
interface LeaveRequestsQuery {
  status?: 'pending' | 'approved' | 'rejected' | 'cancelled' | 'all';
  year?: number;                 // Default: current year
  limit?: number;                // Default: 50
  cursor?: string;
}
```

### Response Success (200)
```typescript
interface LeaveRequestsResponse {
  success: true;
  data: {
    requests: LeaveRequest[];
    pagination: PaginationInfo;
    summary: {
      total_requests: number;
      approved_requests: number;
      pending_requests: number;
      total_days_used: number;
      available_days: number;
    };
  };
}

interface LeaveRequest {
  id: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  hours_requested?: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  created_at: string;
  approved_at?: string;
  approved_by?: UserInfo;
  rejection_reason?: string;
  total_days: number;
}
```

---

## PUT /leave/requests/:id/cancel
**Purpose**: Cancel pending leave request

### Response Success (200)
```typescript
interface CancelLeaveResponse {
  success: true;
  data: {
    request: LeaveRequest; // With status: 'cancelled'
    message: 'Leave request cancelled successfully';
  };
}
```

### Response Error (400)
```typescript
interface CancelLeaveError {
  success: false;
  error: {
    code: 'REQUEST_NOT_CANCELLABLE' | 'REQUEST_NOT_FOUND';
    message: string;
    details?: {
      current_status?: string;
      reason?: string;
    };
  };
}
```

---

## GET /leave/balance
**Purpose**: Get user's leave balance and entitlements

### Response Success (200)
```typescript
interface LeaveBalanceResponse {
  success: true;
  data: {
    current_year: number;
    balances: {
      vacation: {
        entitled: number;          // Annual entitlement
        used: number;             // Days used this year
        pending: number;          // Days in pending requests
        available: number;        // Days available to request
        expires_at?: string;      // If vacation days expire
      };
      sick: {
        entitled: number;
        used: number;
        available: number;
      };
      personal: {
        entitled: number;
        used: number;
        available: number;
      };
    };
    history: {
      year: number;
      total_used: number;
      by_type: Record<string, number>;
    }[];
    upcoming_leave: {
      approved: LeaveRequest[];
      pending: LeaveRequest[];
    };
  };
}
```

---

## GET /leave/calendar
**Purpose**: Get calendar view of leave requests for team/department

### Query Parameters
```typescript
interface LeaveCalendarQuery {
  start_date: string;           // ISO date
  end_date: string;             // ISO date
  department_id?: string;       // Filter by department (supervisor+ only)
  user_ids?: string[];         // Filter by specific users (supervisor+ only)
  include_pending?: boolean;    // Include pending requests (default: false)
}
```

### Response Success (200)
```typescript
interface LeaveCalendarResponse {
  success: true;
  data: {
    calendar: {
      date: string;              // YYYY-MM-DD
      entries: {
        user: UserInfo;
        request: LeaveRequest;
        hours: number;           // Hours on this specific date
      }[];
    }[];
    summary: {
      total_people_out: number;
      by_department: {
        department: DepartmentInfo;
        people_out: number;
      }[];
    };
  };
}
```