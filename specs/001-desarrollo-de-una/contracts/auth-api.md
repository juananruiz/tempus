# Authentication API Contracts

## 📋 Implementation Context

**Related Documents**:
- `spec.md` FR-006: User authentication requirements
- `data-model.md` lines 28-52: Users table with password_hash and roles
- `research.md` lines 40-65: JWT + Refresh Token pattern chosen
- `research.md` lines 50-80: RBAC implementation strategy

**Business Rules to Implement**:
1. Access tokens expire in 15 minutes (short-lived for security)
2. Refresh tokens expire in 30 days (long-lived, stored in httpOnly cookies)
3. Password must be hashed with bcrypt (cost factor: 10)
4. Failed login attempts: rate limit after 5 failures (15-minute cooldown)
5. Inactive accounts (is_active=false) cannot login
6. Update Users.last_login_at on successful authentication

**Security Requirements**:
- HTTPS required for all auth endpoints
- JWT payload includes: user_id, role, permissions, issued_at, expires_at
- Refresh token stored in Redis with user_id as key
- Rate limiting: 5 requests per minute per IP for /auth/login

**RBAC Permissions Map**:
```typescript
worker: ['read:own:timesheet', 'write:own:timesheet', 'read:own:leave']
supervisor: [...worker, 'read:team:timesheet', 'approve:timesheet', 'approve:leave']
hr_admin: [...supervisor, 'read:all:reports', 'manage:leave_policies']
system_admin: ['*'] // All permissions
```

---

## POST /auth/login
**Purpose**: Authenticate user with email/password or SSO token

### Request
```typescript
interface LoginRequest {
  email: string;                    // Required: user email
  password?: string;               // Optional: if SSO token provided
  sso_token?: string;             // Optional: LDAP/AD token
  remember_me?: boolean;          // Default: false
}
```

### Response Success (200)
```typescript
interface LoginResponse {
  success: true;
  data: {
    user: {
      id: string;
      email: string;
      first_name: string;
      last_name: string;
      role: 'worker' | 'supervisor' | 'hr_admin' | 'system_admin';
      department: {
        id: string;
        name: string;
        code: string;
      };
      permissions: string[];        // ['read:own:timesheet', 'approve:timesheet', ...]
    };
    tokens: {
      access_token: string;        // JWT, 15 minutes expiry
      refresh_token: string;       // Secure token, 30 days expiry
      expires_in: number;          // Seconds until access token expires
    };
  };
}
```

### Response Error (401)
```typescript
interface LoginErrorResponse {
  success: false;
  error: {
    code: 'INVALID_CREDENTIALS' | 'ACCOUNT_DISABLED' | 'SSO_ERROR';
    message: string;
    details?: Record<string, unknown>;
  };
}
```

---

## POST /auth/refresh
**Purpose**: Refresh expired access token using refresh token

### Request
```typescript
interface RefreshRequest {
  refresh_token: string;
}
```

### Response Success (200)
```typescript
interface RefreshResponse {
  success: true;
  data: {
    access_token: string;
    expires_in: number;
  };
}
```

---

## POST /auth/logout
**Purpose**: Invalidate user session and tokens

### Request Headers
```
Authorization: Bearer <access_token>
```

### Response Success (200)
```typescript
interface LogoutResponse {
  success: true;
  message: 'Logged out successfully';
}
```

---

## GET /auth/me
**Purpose**: Get current authenticated user information

### Request Headers
```
Authorization: Bearer <access_token>
```

### Response Success (200)
```typescript
interface MeResponse {
  success: true;
  data: {
    user: {
      id: string;
      email: string;
      first_name: string;
      last_name: string;
      role: UserRole;
      department: Department;
      supervisor?: {
        id: string;
        first_name: string;
        last_name: string;
      };
      work_schedule: {
        id: string;
        name: string;
        weekly_hours: number;
      };
      last_login_at: string;      // ISO timestamp
    };
    session: {
      ip_address: string;
      user_agent: string;
      created_at: string;
      expires_at: string;
    };
  };
}
```

---

## Error Responses

### 401 Unauthorized
```typescript
interface UnauthorizedError {
  success: false;
  error: {
    code: 'TOKEN_EXPIRED' | 'TOKEN_INVALID' | 'TOKEN_MISSING';
    message: string;
  };
}
```

### 429 Rate Limited
```typescript
interface RateLimitError {
  success: false;
  error: {
    code: 'RATE_LIMIT_EXCEEDED';
    message: string;
    retry_after: number;          // Seconds until retry allowed
  };
}
```