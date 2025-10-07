// Tempus Time Tracking System - Main Application
// Reference: quickstart.md

import Fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';

import { authController } from './controllers/auth.controller.js';
import { errorHandler } from './middleware/error-handler.js';
import { RATE_LIMIT_WINDOW_MS, RATE_LIMIT_MAX_REQUESTS } from './models/constants.js';

// Create Fastify instance
const server = Fastify({
  logger: {
    level: process.env.LOG_LEVEL || 'info',
    transport: process.env.NODE_ENV === 'development' ? {
      target: 'pino-pretty',
      options: {
        translateTime: 'HH:MM:ss Z',
        ignore: 'pid,hostname',
      },
    } : undefined,
  },
});

// ============================================================================
// PLUGINS
// ============================================================================

// CORS
await server.register(cors, {
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
});

// JWT Authentication
await server.register(jwt, {
  secret: process.env.JWT_SECRET || 'tempus-development-secret-change-in-production',
});

// Rate Limiting
await server.register(rateLimit, {
  max: RATE_LIMIT_MAX_REQUESTS,
  timeWindow: RATE_LIMIT_WINDOW_MS,
  errorResponseBuilder: () => ({
    error: 'Too many requests',
    statusCode: 429,
    code: 'RATE_LIMIT_EXCEEDED',
    message: 'You have exceeded the rate limit. Please try again later.',
  }),
});

// Swagger Documentation
await server.register(swagger, {
  openapi: {
    info: {
      title: 'Tempus Time Tracking API',
      description: 'Enterprise time tracking and leave management system',
      version: '1.0.0',
    },
    servers: [
      {
        url: 'http://localhost:3001',
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
});

await server.register(swaggerUi, {
  routePrefix: '/docs',
  uiConfig: {
    docExpansion: 'list',
    deepLinking: false,
  },
});

// ============================================================================
// ERROR HANDLER
// ============================================================================

server.setErrorHandler(errorHandler);

// ============================================================================
// ROUTES
// ============================================================================

// Health check endpoint
server.get('/health', {
  schema: {
    response: {
      200: {
        type: 'object',
        properties: {
          status: { type: 'string' },
          timestamp: { type: 'string' },
          uptime: { type: 'number' },
          version: { type: 'string' },
        },
      },
    },
  },
  handler: async () => ({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    version: '1.0.0',
  }),
});

// Auth routes
await server.register(authController);

// ============================================================================
// START SERVER
// ============================================================================

const start = async () => {
  try {
    const port = parseInt(process.env.PORT || '3001', 10);
    const host = process.env.HOST || '0.0.0.0';

    await server.listen({ port, host });

    console.log('\n🚀 Tempus Time Tracking System');
    console.log('================================');
    console.log(`✅ Server listening on http://${host}:${port}`);
    console.log(`📝 API Documentation: http://${host}:${port}/docs`);
    console.log(`💚 Health check: http://${host}:${port}/health`);
    console.log(`🔐 Auth endpoints available at /auth/*`);
    console.log('================================\n');
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
};

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  console.log('\n⚠️  SIGTERM received, shutting down gracefully...');
  await server.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('\n⚠️  SIGINT received, shutting down gracefully...');
  await server.close();
  process.exit(0);
});

// Start the server
start();
