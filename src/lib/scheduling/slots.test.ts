import { describe, expect, it } from 'vitest'
import { DEFAULT_WEEKLY_SCHEDULE } from '@/configs/plans-scheduling'
import {
  computeAvailableSlots,
  dateTimeToEpochMs,
  hasIntervalConflict,
} from './slots'

describe('scheduling slots engine', () => {
  // 2027-01-04 is a Monday
  const monday = '2027-01-04'
  const earlyMondayMs = dateTimeToEpochMs(monday, '07:00')

  it('generates slots respecting shift boundaries, conflicts, and buffer', () => {
    const slots = computeAvailableSlots({
      date: monday,
      weeklySchedule: {
        ...DEFAULT_WEEKLY_SCHEDULE,
        monday: {
          enabled: true,
          shifts: [{ start: '09:00', end: '12:00' }],
        },
      },
      blockedDates: [],
      serviceDurationMinutes: 60,
      bufferMinutes: 15,
      minAdvanceMinutes: 30,
      maxAdvanceDays: 30,
      existingBusyIntervals: [{ startMinutes: 600, endMinutes: 660 }], // 10:00-11:00
      allowMultipleShifts: false,
      nowMs: earlyMondayMs,
    })

    // 09:00-10:00 + 15m buffer conflicts with 10:00; 11:00 conflicts with 10:00-11:00 + 15m buffer
    expect(slots).toEqual([])
  })

  it('returns open slots when no conflict exists', () => {
    const slots = computeAvailableSlots({
      date: monday,
      weeklySchedule: {
        ...DEFAULT_WEEKLY_SCHEDULE,
        monday: {
          enabled: true,
          shifts: [{ start: '09:00', end: '11:00' }],
        },
      },
      blockedDates: [],
      serviceDurationMinutes: 30,
      bufferMinutes: 0,
      minAdvanceMinutes: 30,
      maxAdvanceDays: 30,
      existingBusyIntervals: [{ startMinutes: 570, endMinutes: 600 }], // 09:30-10:00
      allowMultipleShifts: false,
      nowMs: earlyMondayMs,
    })

    expect(slots).toEqual(['09:00', '10:00', '10:30'])
  })

  it('returns empty array on blocked dates', () => {
    const slots = computeAvailableSlots({
      date: monday,
      weeklySchedule: DEFAULT_WEEKLY_SCHEDULE,
      blockedDates: [monday],
      serviceDurationMinutes: 30,
      bufferMinutes: 0,
      minAdvanceMinutes: 0,
      maxAdvanceDays: 30,
      existingBusyIntervals: [],
      allowMultipleShifts: true,
      nowMs: earlyMondayMs,
    })

    expect(slots).toEqual([])
  })

  it('only uses second shift when allowMultipleShifts is true', () => {
    const multiShiftSchedule = {
      ...DEFAULT_WEEKLY_SCHEDULE,
      monday: {
        enabled: true,
        shifts: [
          { start: '09:00', end: '10:00' },
          { start: '14:00', end: '15:00' },
        ],
      },
    }

    const single = computeAvailableSlots({
      date: monday,
      weeklySchedule: multiShiftSchedule,
      blockedDates: [],
      serviceDurationMinutes: 60,
      bufferMinutes: 0,
      minAdvanceMinutes: 0,
      maxAdvanceDays: 30,
      existingBusyIntervals: [],
      allowMultipleShifts: false,
      nowMs: earlyMondayMs,
    })

    const multi = computeAvailableSlots({
      date: monday,
      weeklySchedule: multiShiftSchedule,
      blockedDates: [],
      serviceDurationMinutes: 60,
      bufferMinutes: 0,
      minAdvanceMinutes: 0,
      maxAdvanceDays: 30,
      existingBusyIntervals: [],
      allowMultipleShifts: true,
      nowMs: earlyMondayMs,
    })

    expect(single).toEqual(['09:00'])
    expect(multi).toEqual(['09:00', '14:00'])
  })

  it('detects overlapping intervals accurately', () => {
    expect(hasIntervalConflict(540, 600, 600, 660)).toBe(false)
    expect(hasIntervalConflict(540, 601, 600, 660)).toBe(true)
  })
})
