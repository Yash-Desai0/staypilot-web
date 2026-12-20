import { day, tomorrow, seed } from './fixtures';
import { freezeShift } from '../utils/handover';
import { Stay } from '../models/hotel';

export function demoHotel(site: number): ReturnType<typeof seed> {
  const data = seed(site);
  const room = data.rooms[7];
  Object.assign(room, { number: 204, maintenance: false, type: 'Deluxe', rate: 320000 });
  const stay: Stay = {
    id: 'departure',
    name: 'Mohan Shah',
    room,
    guests: 2,
    from: '2026-12-21',
    to: day,
    time: '15:00',
    status: 'In house',
    total: room.rate,
    due: room.rate,
  };
  const arrival: Stay = {
    ...stay,
    id: 'arrival',
    name: 'Ketan Mehta',
    from: day,
    to: tomorrow,
    time: '14:30',
    status: 'Confirmed',
  };
  return {
    ...data,
    rooms: [room],
    stays: site ? [] : [stay, arrival],
    receipts: [],
    log: [],
    opening: 0,
    cash: 0,
    history: [
      freezeShift({
        number: 1,
        actor: 'Receptionist',
        time: '08:00',
        expected: 0,
        counted: 0,
        items: [],
      }),
    ],
  };
}
