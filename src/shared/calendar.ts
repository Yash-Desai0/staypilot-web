export function offset(day: string, delta: number): string {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

export function nights(from: string, to: string) {
  return (Date.parse(to) - Date.parse(from)) / 86400000;
}

// Use stable property-local room keys and half-open nights. Departures release the cell.
export function calendarRows<R, S, K>(
  rooms: R[],
  stays: S[],
  dates: string[],
  key: (room: R) => K,
  interval: (stay: S) => { key: K; from: string; to: string } | undefined,
) {
  const start = dates[0],
    end = offset(dates[dates.length - 1], 1);
  const byRoom = new Map<K, { stay: S; column: number; span: number }[]>();
  for (const stay of stays) {
    const range = interval(stay);
    if (!range || range.from >= end || range.to <= start) continue;
    const bars = byRoom.get(range.key) ?? [];
    bars.push({
      stay,
      column: Math.max(0, nights(start, range.from)) + 2,
      span: nights(range.from < start ? start : range.from, range.to > end ? end : range.to),
    });
    byRoom.set(range.key, bars);
  }
  return rooms.map((room) => {
    const bars = byRoom.get(key(room)) ?? [];
    const gaps = dates.flatMap((date, i) =>
      bars.some((b) => b.column <= i + 2 && b.column + b.span > i + 2)
        ? []
        : [{ date, column: i + 2 }],
    );
    return { room, bars, gaps };
  });
}
