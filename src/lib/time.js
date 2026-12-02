// Time zone helpers (issue #5).
//
// The raw dataset mixes two time zones:
// - `timestamp` is UTC, marked with a `Z` suffix.
// - `LastUseDate` is local (Eastern) wall-clock time, with no offset.
//
// Parsing both naively treats them as if they were in the same zone (and, in
// the browser, the viewer's own zone), which throws off date filtering and
// binning. These helpers parse local times as America/Toronto, and bin and
// format dates in that zone, so the results don't depend on where the viewer
// (or the build machine) is.
//
// This file has no dependencies, so it can be shared by data loaders (Node)
// and pages (browser).

export const TIME_ZONE = "America/Toronto"

const partsFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: TIME_ZONE,
  hourCycle: "h23",
  weekday: "short",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit"
})

const WEEKDAYS = {Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6}

// Wall-clock parts of an instant, in Eastern time.
export function zonedParts(date) {
  const parts = {}
  for (const {type, value} of partsFormatter.formatToParts(date)) parts[type] = value
  return {
    year: +parts.year,
    month: +parts.month,
    day: +parts.day,
    hour: +parts.hour % 24,
    minute: +parts.minute,
    second: +parts.second,
    weekday: WEEKDAYS[parts.weekday]
  }
}

// Offset of Eastern time from UTC at a given instant, in milliseconds.
function offsetAt(time) {
  const wholeSeconds = Math.floor(time / 1000) * 1000
  const p = zonedParts(new Date(wholeSeconds))
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - wholeSeconds
}

// Converts an Eastern wall-clock time to an instant.
function fromZonedWallTime(year, month, day, hour = 0, minute = 0, second = 0, ms = 0) {
  const guess = Date.UTC(year, month - 1, day, hour, minute, second, ms)
  const offset = offsetAt(guess)
  let time = guess - offset
  const offsetCheck = offsetAt(time) // handles instants near a DST change
  if (offsetCheck !== offset) time = guess - offsetCheck
  return new Date(time)
}

const ISO_PATTERN = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3})\d*)?)?)?\s*(Z|[+-]\d{2}:?\d{2})?$/

// Parses a date or date-time string. Strings with an explicit offset (or `Z`)
// are respected; strings without one are read as Eastern wall-clock time.
// Returns null when the string can't be parsed.
export function parseLocalTime(value) {
  if (value == null || value === "") return null
  if (value instanceof Date) return value

  const m = String(value).trim().match(ISO_PATTERN)
  if (m) {
    const [, y, mo, d, h = 0, mi = 0, s = 0, ms = "0", zone] = m
    if (zone) {
      const offset = zone === "Z" ? 0 : (zone[0] === "-" ? -1 : 1) * (+zone.slice(1, 3) * 60 + +zone.slice(-2))
      return new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s, +ms.padEnd(3, "0")) - offset * 60 * 1000)
    }
    return fromZonedWallTime(+y, +mo, +d, +h, +mi, +s, +ms.padEnd(3, "0"))
  }

  // Fallback for other formats: let the JS engine parse it, then reinterpret
  // the wall-clock time it read as Eastern time.
  const parsed = new Date(value)
  if (Number.isNaN(+parsed)) return null
  return fromZonedWallTime(
    parsed.getFullYear(), parsed.getMonth() + 1, parsed.getDate(),
    parsed.getHours(), parsed.getMinutes(), parsed.getSeconds(), parsed.getMilliseconds()
  )
}

const pad = (n, width = 2) => String(n).padStart(width, "0")

// "YYYY-MM-DD" for the Eastern calendar day containing an instant.
export function easternDateKey(date) {
  const p = zonedParts(date)
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`
}

// Start (midnight, Eastern) of the day containing an instant.
export function easternDay(date) {
  const p = zonedParts(date)
  return fromZonedWallTime(p.year, p.month, p.day)
}

// Start (Sunday midnight, Eastern) of the week containing an instant.
export function easternWeek(date) {
  const p = zonedParts(date)
  const sunday = new Date(Date.UTC(p.year, p.month - 1, p.day - p.weekday))
  return fromZonedWallTime(sunday.getUTCFullYear(), sunday.getUTCMonth() + 1, sunday.getUTCDate())
}

// Number of Eastern calendar days between two instants.
export function easternDayCount(start, end) {
  const a = zonedParts(start)
  const b = zonedParts(end)
  return Math.round((Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 864e5)
}

// Formatters, all in Eastern time.
const dateFormatter = new Intl.DateTimeFormat("en-US", {timeZone: TIME_ZONE, month: "long", day: "numeric", year: "numeric"})
const datetimeFormatter = new Intl.DateTimeFormat("en-US", {timeZone: TIME_ZONE, month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit"})
const monthYearFormatter = new Intl.DateTimeFormat("en-US", {timeZone: TIME_ZONE, month: "long", year: "numeric"})

const safely = (formatter) => (value) => {
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(+date) ? "" : formatter.format(date)
}

export const formatDate = safely(dateFormatter)
export const formatDatetime = safely(datetimeFormatter)
export const formatMonthYear = safely(monthYearFormatter)

// Charts: Plot (like d3) labels time axes in the viewer's own time zone, or
// in UTC for a "utc" scale; it can't use another zone. So to show Eastern
// time to every viewer, charts convert each instant to a "wall-clock" date
// whose UTC fields hold the Eastern date and time, and use `type: "utc"` on
// the time scale. Use `formatWallClockDate` / `formatWallClockTime` to format
// those values (e.g., in tooltips). Only use wall-clock dates for display.
const wallClockCache = new Map()
export function wallClock(date) {
  const key = +date
  let result = wallClockCache.get(key)
  if (!result) {
    const p = zonedParts(date)
    result = new Date(Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second))
    wallClockCache.set(key, result)
  }
  return result
}

// Copies rows with the given date fields converted to wall-clock dates.
export const withWallClock = (rows, ...keys) => rows.map(d => {
  const copy = {...d}
  for (const key of keys) copy[key] = d[key] == null ? d[key] : wallClock(d[key])
  return copy
})

export const formatWallClockDate = safely(new Intl.DateTimeFormat("en-US", {timeZone: "UTC", month: "short", day: "numeric", year: "numeric"}))
export const formatWallClockTime = safely(new Intl.DateTimeFormat("en-US", {timeZone: "UTC", month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit"}))
