// Authentication Controller
// Reference: contracts/auth-api.md

import { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { authService } from '../services/auth.service.js';
import { 
  loginSchema, 
  registerSchema, 
  changePasswordSchema,
  LoginInput,
  RegisterInput,
  ChangePasswordInput
} from '../models/schemas.js';
import { authenticate } from '../middleware/authenticate.js';
import { JWT_EXPIRES_IN } from '../models/constants.js';
import { ZodNever } from 'zod/v4';

export const authController: FastifyPluginAsync = async (server) => {
  
  /**
   * POST /auth/register
   * Register a new user account
   * Reference: contracts/auth-api.md
   */
  server.post<{ Body: RegisterInput }>('/auth/register', {
    schema: {
      body: {
        type: 'object',
        required: ['email', 'password', 'first_name', 'last_name'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 8 },
          first_name: { type: 'string', minLength: 1 },
          last_name: { type: 'string', minLength: 1 },
          employee_id: { type: 'string' },
          department: { type: 'string' },
        },
      },
      response: {
        201: {
          type: 'object',
          properties: {
            user: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                email: { type: 'string' },
                first_name: { type: 'string' },
                last_name: { type: 'string' },
                role: { type: 'string' },
              },
            },
            token: { type: 'string' },
          },
        },
      },
    },
    handler: async (request, reply) => {
      // Validate request body with Zod
      const validatedInput = registerSchema.parse(request.body);

      // Register user
      const user = await authService.register(validatedInput);

      // Generate JWT token
      const token = server.jwt.sign(
        {
          userId: user.id,
          email: user.email,
          role: user.role,
        },
        { expiresIn: JWT_EXPIRES_IN }
      );

      return reply.code(201).send({ user, token });
    },
  });

  /**
   * POST /auth/login
   * Authenticate user and return JWT token
   * Reference: contracts/auth-api.md
   */
  server.post<{ Body: LoginInput }>('/auth/login', {
    schema: {
      body: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email' },
          password: { type: 'string', minLength: 8 },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            user: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                email: { type: 'string' },
                first_name: { type: 'string' },
                last_name: { type: 'string' },
                role: { type: 'string' },
              },
            },
            token: { type: 'string' },
          },
        },
      },
    },
    handler: async (request, reply) => {
      // Validate request body with Zod
      const validatedInput = loginSchema.parse(request.body);

      // Authenticate user
      const user = await authService.login(validatedInput);

      // Generate JWT token
      const token = server.jwt.sign(
        {
          userId: user.id,
          email: user.email,
          role: user.role,
        },
        { expiresIn: JWT_EXPIRES_IN }
      );

      return reply.send({ user, token });
    },
  });

  /**
   * GET /auth/me
   * Get current authenticated user
   * Requires authentication
   */
  server.get('/auth/me', {
    onRequest: [authenticate],
    schema: {
      response: {
        200: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            email: { type: 'string' },
            first_name: { type: 'string' },
            last_name: { type: 'string' },
            role: { type: 'string' },
            employee_id: { type: ['string', 'null'] },
            department: { type: ['string', 'null'] },
            is_active: { type: 'boolean' },
          },
        },
      },
    },
    handler: async (request, reply) => {
      const user = await authService.getUserById(request.user.userId);
      return reply.send(user);
    },
  });

  /**
   * POST /auth/refresh
   * Refresh JWT token
   * Requires authentication
   */
  server.post('/auth/refresh', {
    onRequest: [authenticate],
    schema: {
      response: {
        200: {
          type: 'object',
          properties: {
            token: { type: 'string' },
          },
        },
      },
    },
    handler: async (request, reply) => {
      // Generate new JWT token
      const token = server.jwt.sign(
        {
          userId: request.user.userId,
          email: request.user.email,
          role: request.user.role,
        },
        { expiresIn: JWT_EXPIRES_IN }
      );

      return reply.send({ token });
    },
  });

  /**
   * POST /auth/change-password
   * Change user password
   * Requires authentication
   */
  server.post<{ Body: ChangePasswordInput }>('/auth/change-password', {
    onRequest: [authenticate],
    schema: {
      body: {
        type: 'object',
        required: ['current_password', 'new_password'],
        properties: {
          current_password: { type: 'string', minLength: 8 },
          new_password: { type: 'string', minLength: 8 },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            message: { type: 'string' },
          },
        },
      },
    },
    handler: async (request, reply) => {
      // Validate request body with Zod
      const validatedInput = changePasswordSchema.parse(request.body);

      await authService.changePassword(
        request.user.userId,
        validatedInput.current_password,
        validatedInput.new_password
      );

      return reply.send({ message: 'Password changed successfully' });
    },
  });
};