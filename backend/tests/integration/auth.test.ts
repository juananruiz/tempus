// Auth API Contract Tests
// Reference: T008 in tasks.md

import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { PrismaClient } from '@prisma/client';
import Fastify, { FastifyInstance } from 'fastify';
import jwt from '@fastify/jwt';
import { authController } from '../../src/controllers/auth.controller';
import { errorHandler } from '../../src/middleware/error-handler';

const prisma = new PrismaClient();

describe('Auth API Contract Tests', () => {
  let server: FastifyInstance;

  beforeAll(async () => {
    // Create test server instance
    server = Fastify({ logger: false });
    
    // Register JWT plugin
    await server.register(jwt, {
      secret: 'test-secret-key',
    });
    
    // Register error handler
    server.setErrorHandler(errorHandler);
    
    // Register auth controller
    await server.register(authController);
    
    await server.ready();
  });

  afterAll(async () => {
    await server.close();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    // Clean up test data
    await prisma.user.deleteMany({
      where: { email: { contains: 'test' } },
    });
  });

  describe('POST /auth/register', () => {
    it('should register a new user with valid data', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: 'test@example.com',
          password: 'SecurePass123!',
          first_name: 'John',
          last_name: 'Doe',
          employee_id: 'EMP-TEST-001',
          department: 'Engineering',
        },
      });

      expect(response.statusCode).toBe(201);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('user');
      expect(body).toHaveProperty('token');
      expect(body.user.email).toBe('test@example.com');
      expect(body.user.first_name).toBe('John');
      expect(body.user.last_name).toBe('Doe');
      expect(body.user.role).toBe('EMPLOYEE');
      expect(body.user).not.toHaveProperty('password_hash');
      expect(body.token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/); // JWT format
    });

    it('should reject registration with duplicate email', async () => {
      // First registration
      await server.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: 'duplicate@example.com',
          password: 'SecurePass123!',
          first_name: 'John',
          last_name: 'Doe',
        },
      });

      // Attempt duplicate registration
      const response = await server.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: 'duplicate@example.com',
          password: 'AnotherPass123!',
          first_name: 'Jane',
          last_name: 'Smith',
        },
      });

      expect(response.statusCode).toBe(409);
      const body = JSON.parse(response.body);
      expect(body.error).toContain('already');
    });

    it('should reject weak passwords', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: 'weak@example.com',
          password: '123',
          first_name: 'John',
          last_name: 'Doe',
        },
      });

      expect(response.statusCode).toBe(400);
      const body = JSON.parse(response.body);
      expect(body.code).toBe('VALIDATION_ERROR');
    });

    it('should reject invalid email format', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: 'not-an-email',
          password: 'SecurePass123!',
          first_name: 'John',
          last_name: 'Doe',
        },
      });

      expect(response.statusCode).toBe(400);
    });

    it('should reject missing required fields', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: 'test@example.com',
          // Missing password, first_name, last_name
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });

  describe('POST /auth/login', () => {
    beforeEach(async () => {
      // Create test user before each login test
      await server.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: 'logintest@example.com',
          password: 'LoginPass123!',
          first_name: 'Test',
          last_name: 'User',
        },
      });
    });

    it('should login with valid credentials', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/auth/login',
        payload: {
          email: 'logintest@example.com',
          password: 'LoginPass123!',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('user');
      expect(body).toHaveProperty('token');
      expect(body.user.email).toBe('logintest@example.com');
      expect(body.token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/); // JWT format
    });

    it('should reject invalid password', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/auth/login',
        payload: {
          email: 'logintest@example.com',
          password: 'WrongPassword123!',
        },
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error).toContain('Invalid credentials');
    });

    it('should reject non-existent user', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/auth/login',
        payload: {
          email: 'nonexistent@example.com',
          password: 'SomePass123!',
        },
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error).toContain('Invalid credentials');
    });

    it('should reject inactive user', async () => {
      // Deactivate the user
      await prisma.user.update({
        where: { email: 'logintest@example.com' },
        data: { is_active: false },
      });

      const response = await server.inject({
        method: 'POST',
        url: '/auth/login',
        payload: {
          email: 'logintest@example.com',
          password: 'LoginPass123!',
        },
      });

      expect(response.statusCode).toBe(401);
      const body = JSON.parse(response.body);
      expect(body.error).toContain('inactive');
    });
  });

  describe('GET /auth/me', () => {
    let token: string;

    beforeEach(async () => {
      const registerResponse = await server.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: 'metest@example.com',
          password: 'MePass123!',
          first_name: 'Me',
          last_name: 'Test',
        },
      });

      const body = JSON.parse(registerResponse.body);
      token = body.token;
    });

    it('should return current user with valid token', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/auth/me',
        headers: {
          authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.email).toBe('metest@example.com');
      expect(body).not.toHaveProperty('password_hash');
    });

    it('should reject request without token', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/auth/me',
      });

      expect(response.statusCode).toBe(401);
    });

    it('should reject request with invalid token', async () => {
      const response = await server.inject({
        method: 'GET',
        url: '/auth/me',
        headers: {
          authorization: 'Bearer invalid.token.here',
        },
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('POST /auth/refresh', () => {
    let token: string;

    beforeEach(async () => {
      const registerResponse = await server.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: 'refreshtest@example.com',
          password: 'RefreshPass123!',
          first_name: 'Refresh',
          last_name: 'Test',
        },
      });

      const body = JSON.parse(registerResponse.body);
      token = body.token;
    });

    it('should refresh token with valid token', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/auth/refresh',
        headers: {
          authorization: `Bearer ${token}`,
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body).toHaveProperty('token');
      expect(body.token).not.toBe(token); // New token should be different
    });

    it('should reject refresh without token', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/auth/refresh',
      });

      expect(response.statusCode).toBe(401);
    });
  });

  describe('POST /auth/change-password', () => {
    let token: string;

    beforeEach(async () => {
      const registerResponse = await server.inject({
        method: 'POST',
        url: '/auth/register',
        payload: {
          email: 'passwordtest@example.com',
          password: 'OldPass123!',
          first_name: 'Password',
          last_name: 'Test',
        },
      });

      const body = JSON.parse(registerResponse.body);
      token = body.token;
    });

    it('should change password with valid current password', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/auth/change-password',
        headers: {
          authorization: `Bearer ${token}`,
        },
        payload: {
          current_password: 'OldPass123!',
          new_password: 'NewPass123!',
        },
      });

      expect(response.statusCode).toBe(200);
      const body = JSON.parse(response.body);
      expect(body.message).toContain('success');

      // Verify new password works
      const loginResponse = await server.inject({
        method: 'POST',
        url: '/auth/login',
        payload: {
          email: 'passwordtest@example.com',
          password: 'NewPass123!',
        },
      });

      expect(loginResponse.statusCode).toBe(200);
    });

    it('should reject change with incorrect current password', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/auth/change-password',
        headers: {
          authorization: `Bearer ${token}`,
        },
        payload: {
          current_password: 'WrongPassword123!',
          new_password: 'NewPass123!',
        },
      });

      expect(response.statusCode).toBe(401);
    });

    it('should reject weak new password', async () => {
      const response = await server.inject({
        method: 'POST',
        url: '/auth/change-password',
        headers: {
          authorization: `Bearer ${token}`,
        },
        payload: {
          current_password: 'OldPass123!',
          new_password: '123',
        },
      });

      expect(response.statusCode).toBe(400);
    });
  });
});
