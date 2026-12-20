import { describe, it, expect } from 'vitest';
import { offset, overlaps, timeline } from './calendar';
import { seed } from '../data/fixtures';
describe('Calendar night boundaries', () => {
  it('advances hotel dates through leap days and year changes', () => {
    expect(offset('2028-02-28', 1)).toBe('2028-02-29');
    expect(offset('2027-01-01', -1)).toBe('2026-12-31');
  });
  it('allows adjacency and ignores cancelled and checked-out stays', () => {
    const stay = seed(0).stays[1];
    expect(overlaps(stay, '2026-12-22', '2026-12-23')).toBe(true);
    expect(overlaps(stay, '2026-12-23', '2026-12-25')).toBe(false);
    expect(overlaps(stay, '2026-12-20', '2026-12-22')).toBe(false);
    expect(overlaps({ ...stay, status: 'Cancelled' }, stay.from, stay.to)).toBe(false);
    expect(overlaps({ ...stay, status: 'Checked out' }, stay.from, stay.to)).toBe(false);
  });
  it('clips bars crossing both ends of the visible date range', () => {
    const { rooms, stays } = seed(0);
    const dates = ['2026-12-21', '2026-12-22', '2026-12-23'];
    const row = timeline([rooms[0]], [{ ...stays[0], from: '2026-12-18', to: '2026-12-27' }], dates)[0];
    expect(row.bars[0]).toMatchObject({ column: 2, span: 3 });
    expect(row.gaps).toHaveLength(0);
  });
});
