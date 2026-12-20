import { expect, it } from 'vitest';
import { calendarRows, offset } from './calendar';

it('clips cross-month stays to the week and releases the departure night', () => {
  const dates = Array.from({ length: 7 }, (_, i) => offset('2028-02-28', i));
  const stays = [
    { key: 'A', from: '2028-02-27', to: '2028-03-01' },
    { key: 'A', from: '2028-03-02', to: '2028-03-10' },
  ];
  const [a, b] = calendarRows(
    ['A', 'B'],
    stays,
    dates,
    (id) => id,
    (stay) => stay,
  );
  expect(a.bars.map((bar) => [bar.column, bar.span])).toEqual([
    [2, 2],
    [5, 4],
  ]);
  expect(a.gaps).toEqual([{ date: '2028-03-01', column: 4 }]);
  expect(b.gaps).toHaveLength(7);
});

it('handles same-day turnover without blocking a second night', () => {
  const [row] = calendarRows(
    [204],
    [
      { key: 204, from: '2026-12-19', to: '2026-12-20' },
      { key: 204, from: '2026-12-20', to: '2026-12-21' },
    ],
    ['2026-12-20', '2026-12-21'],
    (number) => number,
    (stay) => stay,
  );
  expect(row.bars).toHaveLength(1);
  expect(row.gaps[0].date).toBe('2026-12-21');
});
