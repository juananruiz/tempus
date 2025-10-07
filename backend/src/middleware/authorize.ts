// Authorization Middleware
// Reference: research.md RBAC lines 50-80

import { FastifyRequest, FastifyReply } from 'fastify';
import { ROLE_PERMISSIONS, ROLES } from '../models/constants.js';

/**
 * Authorization middleware factory
 * Checks if user has required permissions based on their role
 */
export function authorize(requiredPermissions: string[]) {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const userRole = request.user.role as keyof typeof ROLE_PERMISSIONS;
    const userPermissions = ROLE_PERMISSIONS[userRole] || [];

    // Check if user has all required permissions
    const hasPermission = requiredPermissions.every((permission) =>
      userPermissions.includes(permission as any)
    );

    if (!hasPermission) {
      return reply.code(403).send({
        error: 'Insufficient permissions',
        statusCode: 403,
        code: 'AUTHORIZATION_ERROR',
        required: requiredPermissions,
      });
    }
  };
}

/**
 * Convenience function: Require ADMIN role
 */
export function requireAdmin() {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    if (request.user.role !== ROLES.ADMIN) {
      return reply.code(403).send({
        error: 'Admin access required',
        statusCode: 403,
        code: 'AUTHORIZATION_ERROR',
      });
    }
  };
}

/**
 * Convenience function: Require SUPERVISOR or ADMIN role
 */
export function requireSupervisorOrAdmin() {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    if (request.user.role !== ROLES.SUPERVISOR && request.user.role !== ROLES.ADMIN) {
      return reply.code(403).send({
        error: 'Supervisor or Admin access required',
        statusCode: 403,
        code: 'AUTHORIZATION_ERROR',
      });
    }
  };
}

/**
 * Check if user owns the resource
 * Used for endpoints like /timesheet/entries (own data only)
 */
export function requireOwnership(resourceUserIdField: string = 'userId') {
  return async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    const params = request.params as Record<string, string>;
    const resourceUserId = params[resourceUserIdField];

    // Allow if user is admin
    if (request.user.role === ROLES.ADMIN) {
      return;
    }

    // Check ownership
    if (resourceUserId !== request.user.userId) {
      return reply.code(403).send({
        error: 'Access denied: You can only access your own resources',
        statusCode: 403,
        code: 'AUTHORIZATION_ERROR',
      });
    }
  };
}
