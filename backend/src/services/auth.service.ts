// Authentication Service
// Reference: contracts/auth-api.md

import bcrypt from 'bcrypt';
import { PrismaClient, User } from '@prisma/client';
import { LoginInput, RegisterInput } from '../models/schemas.js';
import {
  AuthenticationError,
  ValidationError,
  ConflictError,
  NotFoundError,
} from '../models/errors.js';
import { BCRYPT_ROUNDS } from '../models/constants.js';

const prisma = new PrismaClient();

export class AuthService {
  /**
   * Register a new user
   * Reference: contracts/auth-api.md POST /auth/register
   */
  async register(input: RegisterInput): Promise<Omit<User, 'password_hash'>> {
    // Validate email uniqueness
    const existingUser = await prisma.user.findUnique({
      where: { email: input.email },
    });

    if (existingUser) {
      throw new ConflictError('Email already registered');
    }

    // Validate employee_id uniqueness if provided
    if (input.employee_id) {
      const existingEmployeeId = await prisma.user.findUnique({
        where: { employee_id: input.employee_id },
      });

      if (existingEmployeeId) {
        throw new ConflictError('Employee ID already in use');
      }
    }

    // Hash password
    const password_hash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);

    // Create user
    const user = await prisma.user.create({
      data: {
        email: input.email,
        password_hash,
        first_name: input.first_name,
        last_name: input.last_name,
        employee_id: input.employee_id,
        department: input.department,
        role: 'EMPLOYEE', // Default role
      },
    });

    // Log registration in audit trail
    await prisma.auditLog.create({
      data: {
        user_id: user.id,
        action: 'USER_REGISTERED',
        entity_type: 'User',
        entity_id: user.id,
        new_values: {
          email: user.email,
          role: user.role,
        },
      },
    });

    // Remove password_hash from response
    const { password_hash: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Authenticate user and return user data
   * Reference: contracts/auth-api.md POST /auth/login
   */
  async login(input: LoginInput): Promise<Omit<User, 'password_hash'>> {
    // Find user by email
    const user = await prisma.user.findUnique({
      where: { email: input.email },
    });

    if (!user) {
      throw new AuthenticationError('Invalid credentials');
    }

    // Check if user is active
    if (!user.is_active) {
      throw new AuthenticationError('Account is inactive');
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(input.password, user.password_hash);

    if (!isValidPassword) {
      throw new AuthenticationError('Invalid credentials');
    }

    // Update last login timestamp
    await prisma.user.update({
      where: { id: user.id },
      data: { updated_at: new Date() },
    });

    // Log successful login
    await prisma.auditLog.create({
      data: {
        user_id: user.id,
        action: 'USER_LOGIN',
        entity_type: 'User',
        entity_id: user.id,
      },
    });

    // Remove password_hash from response
    const { password_hash: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Get user by ID
   * Used by authentication middleware after JWT verification
   */
  async getUserById(userId: string): Promise<Omit<User, 'password_hash'>> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    if (!user.is_active) {
      throw new AuthenticationError('Account is inactive');
    }

    const { password_hash: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Change user password
   * Reference: contracts/auth-api.md POST /auth/change-password
   */
  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    // Verify current password
    const isValidPassword = await bcrypt.compare(currentPassword, user.password_hash);

    if (!isValidPassword) {
      throw new AuthenticationError('Current password is incorrect');
    }

    // Hash new password
    const password_hash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

    // Update password
    await prisma.user.update({
      where: { id: userId },
      data: { password_hash },
    });

    // Log password change
    await prisma.auditLog.create({
      data: {
        user_id: userId,
        action: 'PASSWORD_CHANGED',
        entity_type: 'User',
        entity_id: userId,
      },
    });
  }

  /**
   * Deactivate user account
   * Admin functionality
   */
  async deactivateUser(userId: string, adminId: string): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundError('User not found');
    }

    await prisma.user.update({
      where: { id: userId },
      data: { is_active: false },
    });

    // Log deactivation
    await prisma.auditLog.create({
      data: {
        user_id: adminId,
        action: 'USER_DEACTIVATED',
        entity_type: 'User',
        entity_id: userId,
        old_values: { is_active: true },
        new_values: { is_active: false },
      },
    });
  }
}

export const authService = new AuthService();
