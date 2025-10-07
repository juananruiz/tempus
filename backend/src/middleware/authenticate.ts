// Authentication Middleware
// Reference: research.md JWT pattern lines 40-65

import { FastifyRequest, FastifyReply } from 'fastify';
import { AuthenticationError } from '../models/errors.js';

// Extend Fastify types to include user
declare module 'fastify' {
  interface FastifyRequest {
    user: {
      userId: string;
      email: string;
      role: string;
    };
  }
}

/**
 * Authentication middleware
 * Verifies JWT token and attaches user info to request
 */
export async function authenticate(
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  try {
    // Extract token from Authorization header
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AuthenticationError('Missing or invalid authorization header');
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify JWT token using Fastify JWT plugin
    const decoded = await request.server.jwt.verify<{
      userId: string;
      email: string;
      role: string;
    }>(token);

    // Attach user info to request
    request.user = {
      userId: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    };
  } catch (error: any) {
    // Handle JWT verification errors
    return reply.code(401).send({
      error: 'Invalid or expired token',
      statusCode: 401,
      code: 'AUTHENTICATION_ERROR',
    });
  }
}
