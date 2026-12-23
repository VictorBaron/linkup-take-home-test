import { describe, expect, it } from 'vitest';
import { formatAge } from './relative-time';

const NOW = new Date('2026-01-10T12:00:00.000Z');

describe('formatAge', () => {
  it.each([
    ['2026-01-10T12:00:05.000Z', 'just now'],
    ['2026-01-10T11:59:01.000Z', 'just now'],
    ['2026-01-10T11:59:00.000Z', '1 min ago'],
    ['2026-01-10T11:00:01.000Z', '59 min ago'],
    ['2026-01-10T11:00:00.000Z', '1 h ago'],
    ['2026-01-09T12:00:01.000Z', '23 h ago'],
    ['2026-01-09T12:00:00.000Z', '1 d ago'],
    ['2026-01-01T12:00:00.000Z', '9 d ago'],
  ])('should describe %s as "%s"', (date, expected) => {
    expect(formatAge({ date, now: NOW })).toBe(expected);
  });
});
