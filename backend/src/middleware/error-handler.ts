// Error Handler Middleware
// Centralized error handling for the application

import { FastifyError, FastifyRequest, FastifyReply } from 'fastify';
import { AppError } from '../models/errors.js';
import { ZodError } from 'zod';

/**
 * Global error handler
 * Catches all errors and returns consistent error responses
 */
export async function errorHandler(
  error: FastifyError | AppError | ZodError | Error,
  request: FastifyRequest,
  reply: FastifyReply
): Promise<void> {
  // Log error with context
  request.log.error({
    error: error.message,
    stack: error.stack,
    url: request.url,
    method: request.method,
    userId: request.user?.userId,
  });

  // Handle Zod validation errors
  if (error instanceof ZodError) {
    return reply.code(400).send({
      error: 'Validation error',
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      details: error.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      })),
    });
  }

  // Handle custom AppError instances
  if (error instanceof AppError) {
    return reply.code(error.statusCode).send({
      error: error.message,
      statusCode: error.statusCode,
      code: error.code,
    });
  }

  // Handle Fastify validation errors
  if ('validation' in error && error.validation) {
    return reply.code(400).send({
      error: 'Validation error',
      statusCode: 400,
      code: 'VALIDATION_ERROR',
      details: error.validation,
    });
  }

  // Handle JWT errors
  if (error.message?.includes('jwt') || error.message?.includes('token')) {
    return reply.code(401).send({
      error: 'Invalid or expired token',
      statusCode: 401,
      code: 'AUTHENTICATION_ERROR',
    });
  }

  // Handle Prisma errors
  if (error.name === 'PrismaClientKnownRequestError') {
    const prismaError = error as any;
    
    // Unique constraint violation
    if (prismaError.code === 'P2002') {
      return reply.code(409).send({
        error: `Duplicate value for field: ${prismaError.meta?.target?.[0] || 'unknown'}`,
        statusCode: 409,
        code: 'CONFLICT',
      });
    }
    
    // Foreign key constraint violation
    if (prismaError.code === 'P2003') {
      return reply.code(400).send({
        error: 'Invalid reference to related resource',
        statusCode: 400,
        code: 'VALIDATION_ERROR',
      });
    }
    
    // Record not found
    if (prismaError.code === 'P2025') {
      return reply.code(404).send({
        error: 'Resource not found',
        statusCode: 404,
        code: 'NOT_FOUND',
      });
    }
  }

  // Generic error response (hide internal details in production)
  const statusCode = 'statusCode' in error ? (error.statusCode || 500) : 500;
  const message = process.env.NODE_ENV === 'production' 
    ? 'Internal server error' 
    : error.message;

  return reply.code(statusCode).send({
    error: message,
    statusCode,
    code: 'INTERNAL_SERVER_ERROR',
  });
}
