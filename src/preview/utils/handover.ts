import { Room, Stay } from '../models/hotel';
import { ShiftItem, ClosedShift } from '../models/handover';
import { money } from './stay';
// The sample hotel opens at 14:00 on every page load.
const started = Date.now();
export const clock = () => new Date(14 * 3600000 + Date.now() - started).toISOString().slice(11, 16);
export function balance(stay: Stay, amount = stay.due): ShiftItem {
  return {
    type: 'Balance',
    id: 'stay-' + stay.id,
    label: stay.name + ' · Room ' + stay.room.number,
    before: money(amount),
  };
}
export function cleaning(room: Room): ShiftItem {
  return {
    type: 'Cleaning',
    id: 'room-' + room.number + '-' + (room.cycle ?? 0),
    label: 'Room ' + room.number + ' · cleaning',
    before: 'Dirty',
  };
}
export function tasks(active: Stay[], rooms: Room[]) {
  return [...active.filter((s) => s.due > 0).map((s) => balance(s)), ...rooms.map(cleaning)];
}
export function freezeShift(shift: ClosedShift): ClosedShift {
  return Object.freeze({
    ...shift,
    items: Object.freeze(shift.items.map((row) => Object.freeze({ ...row }))),
  });
}
export function difference(expected: number, counted: number) {
  const delta = counted - expected;
  return delta === 0 ? 'Balanced' : money(Math.abs(delta)) + (delta < 0 ? ' short' : ' surplus');
}
