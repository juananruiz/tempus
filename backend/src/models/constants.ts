// RBAC Constants and Permissions
// Reference: research.md lines 50-80

export const ROLES = {
  EMPLOYEE: 'EMPLOYEE',
  SUPERVISOR: 'SUPERVISOR',
  ADMIN: 'ADMIN',
} as const;

export const PERMISSIONS = {
  // Timesheet permissions
  VIEW_OWN_TIMESHEET: 'view_own_timesheet',
  MANAGE_OWN_TIMESHEET: 'manage_own_timesheet',
  VIEW_TEAM_TIMESHEET: 'view_team_timesheet',
  VALIDATE_TIMESHEET: 'validate_timesheet',
  
  // Leave permissions
  REQUEST_LEAVE: 'request_leave',
  VIEW_OWN_LEAVE: 'view_own_leave',
  APPROVE_LEAVE: 'approve_leave',
  VIEW_TEAM_LEAVE: 'view_team_leave',
  
  // Admin permissions
  MANAGE_USERS: 'manage_users',
  VIEW_ALL_DATA: 'view_all_data',
  MANAGE_SYSTEM: 'manage_system',
  VIEW_REPORTS: 'view_reports',
  MANAGE_APPROVALS: 'manage_approvals',
} as const;

export const ROLE_PERMISSIONS = {
  [ROLES.EMPLOYEE]: [
    PERMISSIONS.VIEW_OWN_TIMESHEET,
    PERMISSIONS.MANAGE_OWN_TIMESHEET,
    PERMISSIONS.REQUEST_LEAVE,
    PERMISSIONS.VIEW_OWN_LEAVE,
  ],
  [ROLES.SUPERVISOR]: [
    PERMISSIONS.VIEW_OWN_TIMESHEET,
    PERMISSIONS.MANAGE_OWN_TIMESHEET,
    PERMISSIONS.REQUEST_LEAVE,
    PERMISSIONS.VIEW_OWN_LEAVE,
    PERMISSIONS.VIEW_TEAM_TIMESHEET,
    PERMISSIONS.VALIDATE_TIMESHEET,
    PERMISSIONS.APPROVE_LEAVE,
    PERMISSIONS.VIEW_TEAM_LEAVE,
  ],
  [ROLES.ADMIN]: Object.values(PERMISSIONS),
} as const;

// System constants
export const ESCALATION_DAYS = 5;
export const MAX_APPROVAL_LEVELS = 3;
export const JWT_EXPIRES_IN = '24h';
export const BCRYPT_ROUNDS = 10;
export const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
export const RATE_LIMIT_MAX_REQUESTS = 100;
