// Timesheet Service - Time Tracking Business Logic
// Reference: contracts/timesheet-api.md
// Reference: data-model.md lines 69-87 (TimeEntry table)
// Reference: spec.md FR-001 to FR-005

import { PrismaClient, TimeEntry, TimeEntryType, EntryStatus } from '@prisma/client';
import {
  ValidationError,
  BusinessRuleError,
  NotFoundError,
} from '../models/errors.js';

const prisma = new PrismaClient();

// ============================================================================
// Types & Interfaces
// ============================================================================

interface ClockInRequest {
  timestamp?: Date;
  notes?: string;
}

interface ClockOutRequest {
  timestamp?: Date;
  notes?: string;
  break_duration?: number; // Minutes
}

interface TimeEntrySummary {
  is_clocked_in: boolean;
  last_entry_type: TimeEntryType | null;
  today_hours: number; // Only completed sessions
  week_hours: number; // Only completed sessions
  has_open_session: boolean;
  last_clock_in?: Date;
  incomplete_sessions_warning?: string;
}

interface ClockInResponse {
  entry: TimeEntry;
  summary: TimeEntrySummary;
  warnings?: string[];
}

interface ClockOutResponse {
  entry: TimeEntry;
  summary: TimeEntrySummary;
  warnings?: string[];
  session_duration?: number; // Minutes
  missing_clock_in?: boolean;
}

interface DashboardData {
  current_status: 'clocked_out' | 'clocked_in' | 'on_break';
  last_entry?: TimeEntry;
  today: {
    clock_in_time?: Date;
    total_hours: number; // Only completed sessions
    break_minutes: number;
    overtime_hours: number;
    incomplete_sessions: number;
  };
  week: {
    total_hours: number; // Only completed sessions
    days_worked: number;
    overtime_hours: number;
    incomplete_sessions: number;
  };
  pending_approvals: number;
}

// Work schedule definition (for future implementation)
// interface WorkScheduleHours {
//   core_start: string; // e.g., "10:00" - mandatory hours start
//   core_end: string;   // e.g., "14:00" - mandatory hours end  
//   flex_start: string; // e.g., "08:00" - flexible window start
//   flex_end: string;   // e.g., "18:00" - flexible window end
//   tolerance_minutes: number; // Default: 15
// }

// ============================================================================
// TimesheetService Class
// ============================================================================

export class TimesheetService {
  /**
   * Clock in - Record employee arrival
   * Reference: contracts/timesheet-api.md POST /timesheet/clock-in
   * Business Rules:
   * - Must wait 30 min after last clock-out (mandatory break)
   * - Cannot clock in if already clocked in
   * - Warns about open sessions from previous days
   * - Auto-approved only within work schedule; otherwise requires approval
   */
  async clockIn(
    userId: string,
    data: ClockInRequest
  ): Promise<ClockInResponse> {
    const warnings: string[] = [];
    const timestamp = data.timestamp || new Date();

    // Business Rule 1: Validate timestamp (cannot be more than 1 hour in future)
    const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);
    if (timestamp > oneHourFromNow) {
      throw new ValidationError(
        'Timestamp cannot be more than 1 hour in the future'
      );
    }

    // Business Rule 2: Check current status
    const currentStatus = await this.getCurrentStatus(userId);

    // Check if already clocked in
    if (currentStatus.is_clocked_in) {
      throw new BusinessRuleError(
        'Already clocked in. Please clock out before clocking in again.'
      );
    }

    // Business Rule 3: MANDATORY 30-MINUTE BREAK BETWEEN SESSIONS
    // Check if last entry was a clock-out within the last 30 minutes
    const lastEntry = await prisma.timeEntry.findFirst({
      where: { user_id: userId },
      orderBy: { timestamp: 'desc' },
    });

    if (lastEntry && lastEntry.entry_type === 'CLOCK_OUT') {
      const timeSinceLastClockOut = timestamp.getTime() - lastEntry.timestamp.getTime();
      const minutesSinceClockOut = timeSinceLastClockOut / (1000 * 60);
      
      if (minutesSinceClockOut < 30) {
        const remainingMinutes = Math.ceil(30 - minutesSinceClockOut);
        const allowedTime = new Date(lastEntry.timestamp.getTime() + 30 * 60 * 1000);
        
        throw new BusinessRuleError(
          `Mandatory 30-minute break required. You can clock in again at ${allowedTime.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })} (${remainingMinutes} minutes remaining)`
        );
      }
    }

    // Business Rule 4: Check for open sessions (clock-in without clock-out from previous days)
    if (currentStatus.has_open_session && currentStatus.last_clock_in) {
      const lastClockInDate = new Date(currentStatus.last_clock_in).toDateString();
      const todayDate = new Date().toDateString();
      
      if (lastClockInDate !== todayDate) {
        warnings.push(
          `Warning: You have an open session from ${lastClockInDate}. Please create an incident report to correct this.`
        );
      }
    }

    // Business Rule 5: Determine if this should be auto-approved
    // Auto-approve only if within work schedule and not on weekend/holiday
    const status = await this.determineEntryStatus(userId, timestamp, 'CLOCK_IN');

    // Create time entry
    const entry = await prisma.timeEntry.create({
      data: {
        user_id: userId,
        entry_type: 'CLOCK_IN',
        timestamp,
        notes: data.notes,
        status,
      },
    });

    // Get updated summary
    const summary = await this.getCurrentStatus(userId);

    return {
      entry,
      summary,
      warnings: warnings.length > 0 ? warnings : undefined,
    };
  }

  /**
   * Clock out - Record employee departure
   * Reference: contracts/timesheet-api.md POST /timesheet/clock-out
   * Special handling: Allows clock-out without clock-in (creates incident warning)
   * Business Rules:
   * - Allows clock-out even without matching clock-in (warns user)
   * - Deducts break_duration if provided
   * - Forces PENDING status if clock-in is missing
   * - Auto-approved only within work schedule
   */
  async clockOut(
    userId: string,
    data: ClockOutRequest
  ): Promise<ClockOutResponse> {
    const warnings: string[] = [];
    const timestamp = data.timestamp || new Date();
    let missingClockIn = false;
    let sessionDuration: number | undefined;

    // Validate timestamp
    const oneHourFromNow = new Date(Date.now() + 60 * 60 * 1000);
    if (timestamp > oneHourFromNow) {
      throw new ValidationError(
        'Timestamp cannot be more than 1 hour in the future'
      );
    }

    // Check current status
    const currentStatus = await this.getCurrentStatus(userId);

    // Special handling: Clock-out without clock-in (USER REQUIREMENT)
    if (!currentStatus.is_clocked_in) {
      missingClockIn = true;
      warnings.push(
        'Warning: No clock-in found for today. You can create an incident report now or later to correct this.'
      );
    } else {
      // Calculate session duration
      const lastClockIn = await this.getLastClockIn(userId);
      if (lastClockIn) {
        const durationMs = timestamp.getTime() - lastClockIn.timestamp.getTime();
        sessionDuration = Math.floor(durationMs / (1000 * 60)); // Convert to minutes

        // Subtract break duration if provided
        if (data.break_duration) {
          sessionDuration -= data.break_duration;
        }

        // Validate minimum break time was taken (30 minutes mandatory)
        // If session is longer than 6 hours and no break specified, warn
        if (sessionDuration > 360 && !data.break_duration) {
          warnings.push(
            'Warning: Sessions longer than 6 hours require a 30-minute break. Please specify break duration.'
          );
        }
      }
    }

    // Determine if this should be auto-approved
    const status = await this.determineEntryStatus(userId, timestamp, 'CLOCK_OUT');

    // Create time entry
    const entry = await prisma.timeEntry.create({
      data: {
        user_id: userId,
        entry_type: 'CLOCK_OUT',
        timestamp,
        notes: data.notes,
        status: missingClockIn ? 'PENDING' : status, // Force pending if missing clock-in
      },
    });

    // Get updated summary
    const summary = await this.getCurrentStatus(userId);

    return {
      entry,
      summary,
      warnings: warnings.length > 0 ? warnings : undefined,
      session_duration: sessionDuration,
      missing_clock_in: missingClockIn,
    };
  }

  /**
   * Get current time tracking status for user
   * Reference: contracts/timesheet-api.md GET /timesheet/status
   * 
   * CRITICAL: Only counts hours from COMPLETED sessions (matching clock-in/out pairs)
   * Incomplete sessions are tracked but NOT counted in hours worked
   */
  async getCurrentStatus(userId: string): Promise<TimeEntrySummary> {
    // Get last entry to determine current state
    const lastEntry = await prisma.timeEntry.findFirst({
      where: { user_id: userId },
      orderBy: { timestamp: 'desc' },
    });

    const isClockedIn =
      lastEntry?.entry_type === 'CLOCK_IN' ||
      lastEntry?.entry_type === 'BREAK_END';

    // Check for open sessions (clock-in without corresponding clock-out)
    const hasOpenSession = await this.hasOpenSession(userId);

    // Calculate today's hours - ONLY COMPLETED SESSIONS
    const todayHours = await this.calculateCompletedHours(userId, 'today');

    // Calculate week's hours - ONLY COMPLETED SESSIONS
    const weekHours = await this.calculateCompletedHours(userId, 'week');

    // Count incomplete sessions
    const incompleteSessions = await this.countIncompleteSessions(userId);

    const summary: TimeEntrySummary = {
      is_clocked_in: isClockedIn,
      last_entry_type: lastEntry?.entry_type || null,
      today_hours: todayHours,
      week_hours: weekHours,
      has_open_session: hasOpenSession,
      last_clock_in: isClockedIn ? lastEntry?.timestamp : undefined,
    };

    if (incompleteSessions > 0) {
      summary.incomplete_sessions_warning = 
        `You have ${incompleteSessions} incomplete session(s). Hours will not be counted until corrected.`;
    }

    return summary;
  }

  /**
   * Get time entries for user with filtering
   * Reference: contracts/timesheet-api.md GET /timesheet/entries
   */
  async getEntries(
    userId: string,
    options: {
      start_date?: Date;
      end_date?: Date;
      status?: EntryStatus;
      limit?: number;
      cursor?: string;
    } = {}
  ) {
    const limit = Math.min(options.limit || 50, 100);
    const startDate = options.start_date || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const endDate = options.end_date || new Date();

    const where: any = {
      user_id: userId,
      timestamp: {
        gte: startDate,
        lte: endDate,
      },
    };

    if (options.status) {
      where.status = options.status;
    }

    if (options.cursor) {
      where.id = {
        lt: options.cursor,
      };
    }

    const entries = await prisma.timeEntry.findMany({
      where,
      orderBy: { timestamp: 'desc' },
      take: limit + 1, // Fetch one extra to check if there's more
    });

    const hasNext = entries.length > limit;
    const resultEntries = hasNext ? entries.slice(0, limit) : entries;
    const nextCursor = hasNext ? resultEntries[resultEntries.length - 1].id : undefined;

    // Calculate totals
    const totalCount = await prisma.timeEntry.count({ where });
    const summary = await this.calculateEntriesSummary(userId, startDate, endDate);

    return {
      entries: resultEntries,
      pagination: {
        has_next: hasNext,
        next_cursor: nextCursor,
        total_count: totalCount,
      },
      summary,
    };
  }

  /**
   * Get dashboard data (GitHub-inspired)
   * Reference: contracts/timesheet-api.md GET /timesheet/dashboard
   * 
   * CRITICAL: Only counts hours from COMPLETED sessions
   */
  async getDashboard(userId: string): Promise<DashboardData> {
    const lastEntry = await prisma.timeEntry.findFirst({
      where: { user_id: userId },
      orderBy: { timestamp: 'desc' },
    });

    let currentStatus: 'clocked_out' | 'clocked_in' | 'on_break' = 'clocked_out';
    if (lastEntry?.entry_type === 'CLOCK_IN' || lastEntry?.entry_type === 'BREAK_END') {
      currentStatus = 'clocked_in';
    } else if (lastEntry?.entry_type === 'BREAK_START') {
      currentStatus = 'on_break';
    }

    // Today's data - ONLY COMPLETED SESSIONS
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    
    const todayEntries = await prisma.timeEntry.findMany({
      where: {
        user_id: userId,
        timestamp: { gte: todayStart },
      },
      orderBy: { timestamp: 'asc' },
    });

    const clockInTime = todayEntries.find(e => e.entry_type === 'CLOCK_IN')?.timestamp;
    const todayHours = await this.calculateCompletedHours(userId, 'today');
    const todayIncomplete = await this.countIncompleteSessions(userId, todayStart);

    // Week's data - ONLY COMPLETED SESSIONS
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay() + 1); // Monday
    weekStart.setHours(0, 0, 0, 0);

    const weekHours = await this.calculateCompletedHours(userId, 'week');
    const daysWorked = await this.calculateDaysWorked(userId, weekStart);
    const weekIncomplete = await this.countIncompleteSessions(userId, weekStart);

    // Pending approvals count
    const pendingApprovals = await prisma.timeEntry.count({
      where: {
        user_id: userId,
        status: 'PENDING',
      },
    });

    return {
      current_status: currentStatus,
      last_entry: lastEntry || undefined,
      today: {
        clock_in_time: clockInTime,
        total_hours: todayHours,
        break_minutes: 0, // TODO: Calculate from break entries
        overtime_hours: Math.max(0, todayHours - 8), // Assuming 8h standard
        incomplete_sessions: todayIncomplete,
      },
      week: {
        total_hours: weekHours,
        days_worked: daysWorked,
        overtime_hours: Math.max(0, weekHours - 40), // Assuming 40h standard week
        incomplete_sessions: weekIncomplete,
      },
      pending_approvals: pendingApprovals,
    };
  }

  /**
   * Request correction for time entry
   * Reference: contracts/timesheet-api.md POST /timesheet/correction
   */
  async requestCorrection(
    userId: string,
    entryId: string,
    correctedTimestamp: Date,
    reason: string
  ) {
    // Verify entry exists and belongs to user
    const entry = await prisma.timeEntry.findFirst({
      where: {
        id: entryId,
        user_id: userId,
      },
    });

    if (!entry) {
      throw new NotFoundError('Time entry not found');
    }

    if (!reason || reason.trim().length < 10) {
      throw new ValidationError('Correction reason must be at least 10 characters');
    }

    // Create a new pending entry with correction note
    const correctionEntry = await prisma.timeEntry.create({
      data: {
        user_id: userId,
        entry_type: entry.entry_type,
        timestamp: correctedTimestamp,
        notes: `CORRECTION REQUEST: ${reason}\nOriginal timestamp: ${entry.timestamp.toISOString()}`,
        status: 'PENDING',
      },
    });

    // TODO: Create approval workflow
    // TODO: Notify supervisor

    return {
      correction_request: {
        id: correctionEntry.id,
        original_entry_id: entryId,
        corrected_timestamp: correctedTimestamp,
        reason,
        status: 'pending' as const,
        created_at: correctionEntry.created_at,
      },
      message: 'Correction request submitted for approval',
    };
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  /**
   * Determine if entry should be auto-approved based on business rules
   * Reference: data-model.md lines 184-192
   * 
   * Auto-approval rules:
   * - Within work schedule hours (with 15-min tolerance): AUTO_APPROVED
   * - Outside work schedule: PENDING (requires supervisor approval)
   * - Weekends/holidays: PENDING (requires approval)
   * - Corrections: Always PENDING
   * 
   * Work schedule model:
   * - Flexible window: 08:00 - 18:00 (can arrive/leave anytime)
   * - Core/mandatory hours: 10:00 - 14:00 (must be present)
   * - Tolerance: ±15 minutes if core hours are met
   */
  private async determineEntryStatus(
    _userId: string,
    timestamp: Date,
    _entryType: string
  ): Promise<EntryStatus> {
    const hour = timestamp.getHours();
    const minute = timestamp.getMinutes();
    const dayOfWeek = timestamp.getDay(); // 0 = Sunday, 6 = Saturday

    // Rule 1: Weekends require approval
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      return 'PENDING';
    }

    // Rule 2: Get user's work schedule
    // TODO: Fetch from WorkSchedule table per user/department
    // For now, use standard schedule:
    const schedule = {
      flex_start_hour: 8,
      flex_start_minute: 0,
      flex_end_hour: 18,
      flex_end_minute: 0,
      core_start_hour: 10,
      core_start_minute: 0,
      core_end_hour: 14,
      core_end_minute: 0,
      tolerance_minutes: 15,
    };

    // Convert timestamp to minutes since midnight for easier comparison
    const timestampMinutes = hour * 60 + minute;
    const flexStartMinutes = schedule.flex_start_hour * 60 + schedule.flex_start_minute;
    const flexEndMinutes = schedule.flex_end_hour * 60 + schedule.flex_end_minute;

    // Rule 3: Within flexible window (with tolerance) = auto-approved
    const flexStartWithTolerance = flexStartMinutes - schedule.tolerance_minutes;
    const flexEndWithTolerance = flexEndMinutes + schedule.tolerance_minutes;

    if (timestampMinutes >= flexStartWithTolerance && timestampMinutes <= flexEndWithTolerance) {
      return 'AUTO_APPROVED';
    }

    // Rule 4: Outside flexible window = requires approval (overtime/unusual hours)
    return 'PENDING';
  }

  /**
   * Get last clock-in entry for user
   */
  private async getLastClockIn(userId: string): Promise<TimeEntry | null> {
    return prisma.timeEntry.findFirst({
      where: {
        user_id: userId,
        entry_type: 'CLOCK_IN',
      },
      orderBy: { timestamp: 'desc' },
    });
  }

  /**
   * Check if user has open session (clock-in without clock-out)
   */
  private async hasOpenSession(userId: string): Promise<boolean> {
    const lastEntry = await prisma.timeEntry.findFirst({
      where: { user_id: userId },
      orderBy: { timestamp: 'desc' },
    });

    if (!lastEntry) return false;

    // Open session if last entry is clock-in or break-end
    return (
      lastEntry.entry_type === 'CLOCK_IN' ||
      lastEntry.entry_type === 'BREAK_END'
    );
  }

  /**
   * Calculate hours from COMPLETED sessions only (wrapper for backwards compatibility)
   * @deprecated Use calculateCompletedHours instead
   */
  private async _calculateTodayHours(userId: string): Promise<number> {
    return this.calculateCompletedHours(userId, 'today');
  }

  /**
   * Calculate hours from COMPLETED sessions only (wrapper for backwards compatibility)
   * @deprecated Use calculateCompletedHours instead
   */
  private async _calculateWeekHours(userId: string): Promise<number> {
    return this.calculateCompletedHours(userId, 'week');
  }

  /**
   * Calculate hours from COMPLETED sessions only
   * A completed session = clock-in followed by clock-out
   * 
   * CRITICAL BUSINESS RULE: Incomplete sessions are NOT counted in hours worked
   */
  private async calculateCompletedHours(
    userId: string,
    period: 'today' | 'week'
  ): Promise<number> {
    const startDate = new Date();
    
    if (period === 'today') {
      startDate.setHours(0, 0, 0, 0);
    } else {
      // Week starts on Monday
      startDate.setDate(startDate.getDate() - startDate.getDay() + 1);
      startDate.setHours(0, 0, 0, 0);
    }

    const entries = await prisma.timeEntry.findMany({
      where: {
        user_id: userId,
        timestamp: { gte: startDate },
        entry_type: { in: ['CLOCK_IN', 'CLOCK_OUT'] },
      },
      orderBy: { timestamp: 'asc' },
    });

    // Only count paired entries (completed sessions)
    return this.calculateHoursFromCompletedSessions(entries);
  }

  /**
   * Count incomplete sessions (clock-in without clock-out, or vice versa)
   */
  private async countIncompleteSessions(
    userId: string,
    startDate?: Date
  ): Promise<number> {
    const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const entries = await prisma.timeEntry.findMany({
      where: {
        user_id: userId,
        timestamp: { gte: start },
        entry_type: { in: ['CLOCK_IN', 'CLOCK_OUT'] },
      },
      orderBy: { timestamp: 'asc' },
    });

    let incompleteCount = 0;
    let expectingClockOut = false;

    for (const entry of entries) {
      if (entry.entry_type === 'CLOCK_IN') {
        if (expectingClockOut) {
          // Found clock-in without previous clock-out
          incompleteCount++;
        }
        expectingClockOut = true;
      } else if (entry.entry_type === 'CLOCK_OUT') {
        if (!expectingClockOut) {
          // Found clock-out without previous clock-in
          incompleteCount++;
        }
        expectingClockOut = false;
      }
    }

    // If still expecting clock-out, current session is incomplete
    if (expectingClockOut) {
      incompleteCount++;
    }

    return incompleteCount;
  }

  /**
   * Calculate days worked in period
   */
  private async calculateDaysWorked(
    userId: string,
    startDate: Date
  ): Promise<number> {
    const entries = await prisma.timeEntry.findMany({
      where: {
        user_id: userId,
        timestamp: { gte: startDate },
        entry_type: 'CLOCK_IN',
      },
      select: { timestamp: true },
    });

    // Count unique dates
    const uniqueDates = new Set(
      entries.map(e => e.timestamp.toDateString())
    );

    return uniqueDates.size;
  }

  /**
   * Calculate total hours from COMPLETED paired clock-in/out entries ONLY
   * Incomplete sessions (orphaned clock-in or clock-out) are skipped
   * 
   * CRITICAL: This enforces the business rule that incomplete sessions don't count
   */
  private calculateHoursFromCompletedSessions(entries: TimeEntry[]): number {
    let totalMinutes = 0;
    let lastClockIn: Date | null = null;

    for (const entry of entries) {
      if (entry.entry_type === 'CLOCK_IN') {
        // Store clock-in, waiting for matching clock-out
        lastClockIn = entry.timestamp;
      } else if (entry.entry_type === 'CLOCK_OUT' && lastClockIn) {
        // Found matching clock-out - count this session
        const durationMs = entry.timestamp.getTime() - lastClockIn.getTime();
        totalMinutes += durationMs / (1000 * 60);
        lastClockIn = null; // Reset
      } else if (entry.entry_type === 'CLOCK_OUT' && !lastClockIn) {
        // Orphaned clock-out (no matching clock-in) - SKIP, don't count
        continue;
      }
    }

    // If lastClockIn is still set, it's an incomplete session - don't count it
    // This session is still open

    return Math.round((totalMinutes / 60) * 100) / 100; // Round to 2 decimals
  }

  /**
   * DEPRECATED: Old method that counted all entries
   * Kept for reference but should not be used
   */
  private calculateHoursFromEntries(entries: TimeEntry[]): number {
    return this.calculateHoursFromCompletedSessions(entries);
  }

  /**
   * Calculate summary statistics for entries
   */
  private async calculateEntriesSummary(
    userId: string,
    startDate: Date,
    endDate: Date
  ) {
    const entries = await prisma.timeEntry.findMany({
      where: {
        user_id: userId,
        timestamp: {
          gte: startDate,
          lte: endDate,
        },
      },
      orderBy: { timestamp: 'asc' },
    });

    const totalHours = this.calculateHoursFromEntries(entries);
    
    const approvedEntries = entries.filter(e => 
      e.status === 'APPROVED' || e.status === 'AUTO_APPROVED'
    );
    const approvedHours = this.calculateHoursFromEntries(approvedEntries);

    const pendingEntries = entries.filter(e => e.status === 'PENDING');
    const pendingHours = this.calculateHoursFromEntries(pendingEntries);

    return {
      total_hours: totalHours,
      approved_hours: approvedHours,
      pending_hours: pendingHours,
      overtime_hours: Math.max(0, totalHours - 160), // Assuming 160h/month standard
    };
  }
}
