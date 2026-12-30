import type { DayOfWeekKey, TimeShift, WeeklyAvailability } from '@/_types/scheduling'

// America/Sao_Paulo offset (-03:00, Brazil no longer observes DST).
const BRT_OFFSET_MINUTES = -180

const WEEKDAY_KEYS: readonly DayOfWeekKey[] = [
  'sunday',
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
]

export interface BusyInterval {
  startMinutes: number
  endMinutes: number
}

export interface ComputeSlotsInput {
  date: string // YYYY-MM-DD
  weeklySchedule: WeeklyAvailability
  blockedDates: string[]
  serviceDurationMinutes: number
  bufferMinutes: number
  minAdvanceMinutes: number
  maxAdvanceDays: number
  existingBusyIntervals: BusyInterval[]
  allowMultipleShifts: boolean
  nowMs?: number
}

export function parseTimeToMinutes(time: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time)
  if (!match) return null
  return Number(match[1]) * 60 + Number(match[2])
}

export function formatMinutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

export function isValidDateString(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const [year, month, day] = date.split('-').map(Number)
  const parsed = new Date(Date.UTC(year, month - 1, day))
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  )
}

export function getDayOfWeekKey(date: string): DayOfWeekKey | null {
  if (!isValidDateString(date)) return null
  const [year, month, day] = date.split('-').map(Number)
  const utcDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0))
  return WEEKDAY_KEYS[utcDate.getUTCDay()] ?? null
}

// Converts local BRT date + HH:mm into UTC epoch milliseconds.
export function dateTimeToEpochMs(date: string, time: string): number {
  const [year, month, day] = date.split('-').map(Number)
  const minutes = parseTimeToMinutes(time)
  if (minutes === null) {
    throw new Error('Invalid time format')
  }
  const hours = Math.floor(minutes / 60)
  const mins = minutes % 60
  const utcMs = Date.UTC(year, month - 1, day, hours, mins, 0, 0)
  return utcMs - BRT_OFFSET_MINUTES * 60_000
}

export function getCurrentBrtDateString(nowMs = Date.now()): string {
  const brtDate = new Date(nowMs + BRT_OFFSET_MINUTES * 60_000)
  const year = brtDate.getUTCFullYear()
  const month = String(brtDate.getUTCMonth() + 1).padStart(2, '0')
  const day = String(brtDate.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function hasIntervalConflict(
  startA: number,
  endA: number,
  startB: number,
  endB: number
): boolean {
  return startA < endB && startB < endA
}

export function computeAvailableSlots(input: ComputeSlotsInput): string[] {
  const {
    date,
    weeklySchedule,
    blockedDates,
    serviceDurationMinutes,
    bufferMinutes,
    minAdvanceMinutes,
    maxAdvanceDays,
    existingBusyIntervals,
    allowMultipleShifts,
    nowMs = Date.now(),
  } = input

  if (!isValidDateString(date) || serviceDurationMinutes <= 0) {
    return []
  }

  if (blockedDates.includes(date)) {
    return []
  }

  const todayBrt = getCurrentBrtDateString(nowMs)
  if (date < todayBrt) {
    return []
  }

  // Enforce maximum advance booking window
  const maxAllowedMs = nowMs + maxAdvanceDays * 24 * 60 * 60_000
  const dateStartMs = dateTimeToEpochMs(date, '00:00')
  if (dateStartMs > maxAllowedMs) {
    return []
  }

  const dayKey = getDayOfWeekKey(date)
  if (!dayKey) return []

  const dayConfig = weeklySchedule[dayKey]
  if (!dayConfig?.enabled || !dayConfig.shifts.length) {
    return []
  }

  const shifts: TimeShift[] = allowMultipleShifts
    ? dayConfig.shifts
    : dayConfig.shifts.slice(0, 1)

  const minAllowedStartMs = nowMs + minAdvanceMinutes * 60_000
  const stepMinutes = Math.max(15, Math.min(30, serviceDurationMinutes))
  const safeBuffer = Math.max(0, bufferMinutes)
  const slots: string[] = []

  for (const shift of shifts) {
    const shiftStart = parseTimeToMinutes(shift.start)
    const shiftEnd = parseTimeToMinutes(shift.end)
    if (shiftStart === null || shiftEnd === null || shiftStart >= shiftEnd) {
      continue
    }

    for (
      let cursor = shiftStart;
      cursor + serviceDurationMinutes <= shiftEnd;
      cursor += stepMinutes
    ) {
      const slotEnd = cursor + serviceDurationMinutes
      const startTime = formatMinutesToTime(cursor)
      const slotStartMs = dateTimeToEpochMs(date, startTime)

      if (slotStartMs < minAllowedStartMs) {
        continue
      }

      const overlaps = existingBusyIntervals.some(busy =>
        hasIntervalConflict(
          cursor,
          slotEnd + safeBuffer,
          busy.startMinutes,
          busy.endMinutes + safeBuffer
        )
      )

      if (!overlaps) {
        slots.push(startTime)
      }
    }
  }

  return Array.from(new Set(slots)).sort()
}
