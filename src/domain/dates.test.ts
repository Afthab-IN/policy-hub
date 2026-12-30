import { describe, expect, it } from 'vitest';
import {
  addDays,
  addMonths,
  addYears,
  dateOf,
  dayNumber,
  daysBetween,
  formatLong,
  formatShort,
  fromDayNumber,
  isIsoDate,
  maxDate,
  minDate,
  relativeDays,
} from './dates';

describe('calendar dates', () => {
  it('validates real calendar dates only', () => {
    expect(isIsoDate('2026-12-30')).toBe(true);
    expect(isIsoDate('2028-02-29')).toBe(true);
    expect(isIsoDate('2026-02-29')).toBe(false);
    expect(isIsoDate('2026-13-01')).toBe(false);
    expect(isIsoDate('30/12/2026')).toBe(false);
    expect(() => dayNumber('2026-02-30')).toThrow(/Not a calendar date/);
  });

  it('round-trips day numbers', () => {
    expect(dayNumber('1970-01-01')).toBe(0);
    expect(fromDayNumber(dayNumber('2026-12-30'))).toBe('2026-12-30');
  });

  it('adds days across month, year and leap boundaries', () => {
    expect(addDays('2026-12-30', 2)).toBe('2027-01-01');
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
    // US daylight saving starts 8 March 2026; UTC day arithmetic must not lose a day.
    expect(addDays('2026-03-07', 2)).toBe('2026-03-09');
  });

  it('counts days between dates in either direction', () => {
    expect(daysBetween('2026-12-01', '2026-12-31')).toBe(30);
    expect(daysBetween('2026-12-31', '2026-12-01')).toBe(-30);
    expect(daysBetween('2027-12-30', '2028-12-30')).toBe(366);
  });

  it('adds months and clamps to the end of shorter months', () => {
    expect(addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
    expect(addMonths('2026-11-15', 3)).toBe('2027-02-15');
    expect(addMonths('2026-03-31', -1)).toBe('2026-02-28');
  });

  it('adds years to the same calendar date, with 29 February becoming 28 February', () => {
    expect(addYears('2026-12-01', 1)).toBe('2027-12-01');
    expect(addYears('2028-02-29', 1)).toBe('2029-02-28');
    expect(addYears('2028-02-29', 4)).toBe('2032-02-29');
  });

  it('takes the UTC date of a timestamp', () => {
    expect(dateOf('2026-12-30T23:59:59Z')).toBe('2026-12-30');
    expect(dateOf('2026-12-30T22:00:00-05:00')).toBe('2026-12-31');
    expect(() => dateOf('yesterday')).toThrow();
  });

  it('formats dates for documents and tables', () => {
    expect(formatLong('2026-12-01')).toBe('1 December 2026');
    expect(formatShort('2026-09-14')).toBe('14 Sep 2026');
  });

  it('describes relative days', () => {
    expect(relativeDays('2026-12-30', '2026-12-30')).toBe('today');
    expect(relativeDays('2026-12-31', '2026-12-30')).toBe('tomorrow');
    expect(relativeDays('2026-12-25', '2026-12-30')).toBe('5 days ago');
    expect(relativeDays('2027-01-09', '2026-12-30')).toBe('in 10 days');
  });

  it('picks the earliest and latest date', () => {
    expect(minDate('2026-05-01', '2025-01-01', '2027-01-01')).toBe('2025-01-01');
    expect(maxDate('2026-05-01', '2025-01-01', '2027-01-01')).toBe('2027-01-01');
  });
});
