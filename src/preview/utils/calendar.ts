import { Room, Stay } from '../models/hotel';
import { calendarRows } from '../../shared/calendar';
export { offset } from '../../shared/calendar';
export function blocks(stay: Stay) {
  return stay.status === 'Confirmed' || stay.status === 'In house';
}
export function overlaps(stay: Stay, from: string, to: string) {
  return blocks(stay) && stay.from < to && from < stay.to;
}

export function timeline(rooms: Room[], stays: Stay[], dates: string[]) {
  return calendarRows(
    rooms,
    stays,
    dates,
    (room) => room.number,
    (stay) => (blocks(stay) ? { key: stay.room.number, from: stay.from, to: stay.to } : undefined),
  );
}
