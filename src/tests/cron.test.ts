import { describe, expect, it } from 'vitest';
import { cronMatches, parseCron } from '../scheduler/cron.js';

describe('cron parser', () => {
  it('matches configured hours', () => {
    const cron = parseCron('0 3,9,15,21 * * *');

    expect(cronMatches(cron, {
      minute: 0,
      hour: 9,
      dayOfMonth: 22,
      month: 5,
      dayOfWeek: 5,
    })).toBe(true);

    expect(cronMatches(cron, {
      minute: 30,
      hour: 9,
      dayOfMonth: 22,
      month: 5,
      dayOfWeek: 5,
    })).toBe(false);
  });
});
