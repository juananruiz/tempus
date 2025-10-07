// Shared types and Zod schemas for validation
// Reference: contracts/auth-api.md

import { z } from 'zod';

// ============================================================================
// AUTH SCHEMAS
// ============================================================================

export const loginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

export const registerSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  first_name: z.string().min(1, 'First name is required'),
  last_name: z.string().min(1, 'Last name is required'),
  employee_id: z.string().optional(),
  department: z.string().optional(),
});

export const changePasswordSchema = z.object({
  current_password: z.string().min(8),
  new_password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

// ============================================================================
// TIMESHEET SCHEMAS
// ============================================================================

export const clockInSchema = z.object({
  timestamp: z.string().datetime().optional(),
  location: z.object({
    latitude: z.number().optional(),
    longitude: z.number().optional(),
    accuracy: z.number().optional(),
  }).optional(),
  notes: z.string().max(500).optional(),
});

export const clockOutSchema = z.object({
  timestamp: z.string().datetime().optional(),
  location: z.object({
    latitude: z.number().optional(),
    longitude: z.number().optional(),
    accuracy: z.number().optional(),
  }).optional(),
  notes: z.string().max(500).optional(),
});

export type ClockInInput = z.infer<typeof clockInSchema>;
export type ClockOutInput = z.infer<typeof clockOutSchema>;

// ============================================================================
// LEAVE REQUEST SCHEMAS
// ============================================================================

export const leaveRequestSchema = z.object({
  leave_type: z.enum(['VACATION', 'SICK_LEAVE', 'PERSONAL', 'UNPAID', 'BEREAVEMENT', 'JURY_DUTY']),
  start_date: z.string().datetime(),
  end_date: z.string().datetime(),
  hours_requested: z.number().positive(),
  reason: z.string().optional(),
  attachments: z.array(z.string()).optional(),
});

export type LeaveRequestInput = z.infer<typeof leaveRequestSchema>;

// ============================================================================
// APPROVAL SCHEMAS
// ============================================================================

export const approvalDecisionSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  decision_notes: z.string().optional(),
});

export type ApprovalDecisionInput = z.infer<typeof approvalDecisionSchema>;
