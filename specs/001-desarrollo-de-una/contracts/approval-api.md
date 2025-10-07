# Approval Workflow API Contracts

## 📋 Implementation Context

**Related Documents**:
- `spec.md` FR-008: Approval chain up to 3 hierarchical levels
- `spec.md` FR-009: 5-day escalation rule
- `data-model.md` lines 109-121: ApprovalChain table (defines hierarchy)
- `data-model.md` lines 123-142: Approval table (tracks decisions)
- `data-model.md` lines 194-201: Approval workflow business rules

**Business Rules to Implement**:
1. Maximum 3 hierarchical approval levels (level 1 → supervisor, level 2 → manager, level 3 → HR/director)
2. Auto-escalation after 5 days without response
3. Escalated requests skip the non-responsive approver
4. Final level rejection = request rejected
5. Approval at any level before final = forward to next level
6. Display `is_overdue` flag for requests > 3 days without decision

**Escalation Logic**:
- Background job checks Approval.created_at against 5-day threshold
- If no decision and escalated_at IS NULL: escalate to next level
- Set escalated_at timestamp, increment approval_level
- Create new Approval record for next approver in chain
- Notify new approver via system notification

**Database Schema References**:
- ApprovalChain: Maps (department_id, level) → approver_id
- Approval: Tracks each approval step with status, timestamps, escalation

---

## GET /approvals/pending
**Purpose**: Get pending approvals for supervisor/admin

### Query Parameters
```typescript
interface PendingApprovalsQuery {
  type?: 'time_entry' | 'leave_request' | 'all';  // Default: 'all'
  department_id?: string;                          // Filter by department (admin only)
  limit?: number;                                  // Default: 50
  cursor?: string;
}
```

### Response Success (200)
```typescript
interface PendingApprovalsResponse {
  success: true;
  data: {
    approvals: PendingApproval[];
    pagination: PaginationInfo;
    summary: {
      total_pending: number;
      overdue_count: number;     // Requests > 3 days old
      by_type: {
        time_entries: number;
        leave_requests: number;
      };
    };
  };
}

interface PendingApproval {
  id: string;
  request_id: string;
  request_type: 'time_entry' | 'leave_request';
  requester: {
    id: string;
    name: string;
    department: string;
    avatar_url?: string;
  };
  approval_level: number;        // 1, 2, or 3
  created_at: string;
  days_pending: number;
  escalates_in_days: number;     // Days until auto-escalation
  is_overdue: boolean;          // True if > 3 days pending
  
  // Request-specific data
  details: TimeEntryApproval | LeaveRequestApproval;
}

interface TimeEntryApproval {
  entry_type: 'clock_in' | 'clock_out' | 'correction';
  timestamp: string;
  original_timestamp?: string;   // For corrections
  reason?: string;               // For corrections
  location?: Record<string, unknown>;
  notes?: string;
}

interface LeaveRequestApproval {
  leave_type: string;
  start_date: string;
  end_date: string;
  total_days: number;
  reason: string;
  balance_impact: {
    current_balance: number;
    remaining_after: number;
  };
}
```

---

## POST /approvals/:id/approve
**Purpose**: Approve pending request

### Request
```typescript
interface ApprovalDecision {
  decision_reason?: string;      // Optional comment
  conditions?: string;           // Special conditions or notes
}
```

### Response Success (200)
```typescript
interface ApprovalResponse {
  success: true;
  data: {
    approval: {
      id: string;
      status: 'approved';
      decided_at: string;
      decision_reason?: string;
      conditions?: string;
    };
    request_status: 'approved' | 'pending_next_level';
    next_approver?: {
      id: string;
      name: string;
      level: number;
    };
    notifications_sent: string[];  // User IDs notified
  };
}
```

---

## POST /approvals/:id/reject
**Purpose**: Reject pending request

### Request
```typescript
interface RejectionDecision {
  decision_reason: string;       // Required for rejections
  allow_resubmission?: boolean;  // Default: true
}
```

### Response Success (200)
```typescript
interface RejectionResponse {
  success: true;
  data: {
    approval: {
      id: string;
      status: 'rejected';
      decided_at: string;
      decision_reason: string;
      allow_resubmission: boolean;
    };
    request_status: 'rejected';
    notifications_sent: string[];
  };
}
```

---

## GET /approvals/history
**Purpose**: Get approval history for supervisor

### Query Parameters
```typescript
interface ApprovalHistoryQuery {
  start_date?: string;           // ISO date, default: 30 days ago
  end_date?: string;             // ISO date, default: today
  status?: 'approved' | 'rejected' | 'all';
  requester_id?: string;         // Filter by specific employee
  limit?: number;
  cursor?: string;
}
```

### Response Success (200)
```typescript
interface ApprovalHistoryResponse {
  success: true;
  data: {
    approvals: CompletedApproval[];
    pagination: PaginationInfo;
    statistics: {
      total_decisions: number;
      approved_count: number;
      rejected_count: number;
      average_decision_time_hours: number;
      approval_rate: number;      // Percentage
    };
  };
}

interface CompletedApproval {
  id: string;
  request_id: string;
  request_type: 'time_entry' | 'leave_request';
  requester: UserInfo;
  status: 'approved' | 'rejected';
  decision_reason?: string;
  decided_at: string;
  decision_time_hours: number;   // Time from creation to decision
  details: TimeEntryApproval | LeaveRequestApproval;
}
```

---

## POST /approvals/bulk-action
**Purpose**: Approve or reject multiple requests at once

### Request
```typescript
interface BulkApprovalRequest {
  approval_ids: string[];       // Max 50 approvals per request
  action: 'approve' | 'reject';
  decision_reason?: string;     // Applied to all
  conditions?: string;          // Applied to all approvals
}
```

### Response Success (200)
```typescript
interface BulkApprovalResponse {
  success: true;
  data: {
    processed: number;
    successful: string[];         // Approval IDs successfully processed
    failed: {
      approval_id: string;
      error: string;
    }[];
    notifications_sent: string[];
  };
}
```

---

## GET /approvals/delegation
**Purpose**: Get current approval delegations

### Response Success (200)
```typescript
interface DelegationResponse {
  success: true;
  data: {
    active_delegations: {
      id: string;
      delegate_to: UserInfo;
      start_date: string;
      end_date: string;
      reason: string;
      created_at: string;
    }[];
    incoming_delegations: {
      id: string;
      delegated_by: UserInfo;
      start_date: string;
      end_date: string;
      pending_count: number;
    }[];
  };
}
```

---

## POST /approvals/delegate
**Purpose**: Delegate approval authority to another supervisor

### Request
```typescript
interface DelegationRequest {
  delegate_to_id: string;       // Must be another supervisor
  start_date: string;           // ISO date
  end_date: string;             // ISO date
  reason: string;               // Vacation, sick leave, etc.
}
```

### Response Success (201)
```typescript
interface DelegationCreateResponse {
  success: true;
  data: {
    delegation: {
      id: string;
      delegate_to: UserInfo;
      start_date: string;
      end_date: string;
      reason: string;
      created_at: string;
    };
    transferred_approvals: number; // Count of pending approvals transferred
  };
}
```