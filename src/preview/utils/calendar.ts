import { Room, Stay } from '../models/hotel';
import { nights } from './stay';

export function offset(day: string, delta: number): string {
  const date = new Date(day + 'T00:00:00Z');
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}
export function blocks(stay: Stay) {
  return stay.status === 'Confirmed' || stay.status === 'In house';
}
export function overlaps(stay: Stay, from: string, to: string) {
  return blocks(stay) && stay.from < to && from < stay.to;
}

export function timeline(rooms: Room[], stays: Stay[], dates: string[]) {
  const start = dates[0],
    end = offset(dates[dates.length - 1], 1);
  const byRoom = new Map<number, Stay[]>();
  for (const stay of stays) {
    if (!overlaps(stay, start, end)) continue;
    const key = stay.room.number;
    if (!byRoom.has(key)) byRoom.set(key, []);
    byRoom.get(key)!.push(stay);
  }
  return rooms.map((room) => {
    const bookings = byRoom.get(room.number) ?? [];
    const bars = bookings.map((stay) => ({
      stay,
      column: Math.max(0, nights(start, stay.from)) + 2,
      span: nights(stay.from < start ? start : stay.from, stay.to > end ? end : stay.to),
    }));
    const gaps = dates.flatMap((date, index) =>
      bookings.some((s) => s.from <= date && date < s.to) ? [] : [{ date, column: index + 2 }],
    );
    return { room, bars, gaps };
  });
}
