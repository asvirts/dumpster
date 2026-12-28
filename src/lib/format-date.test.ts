import { afterEach, expect, test } from 'bun:test';
import { formatDate } from './geo';

const originalTz = process.env.TZ;

afterEach(() => {
  if (originalTz === undefined) delete process.env.TZ;
  else process.env.TZ = originalTz;
});

test('formatDate shows the stored day in every time zone', () => {
  for (const tz of ['UTC', 'America/Los_Angeles', 'Asia/Tokyo']) {
    process.env.TZ = tz;
    expect(formatDate('2025-08-02')).toBe('Aug 2, 2025');
  }
});
