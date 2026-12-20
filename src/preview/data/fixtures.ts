import { entry } from '../models/activity';
import { balance, cleaning, freezeShift } from '../utils/handover';
import { review } from '../models/handover';
import { initialReceipts } from '../utils/billing';
import { Room, Stay } from '../models/hotel';
import { money, nights } from '../utils/stay';
export const day = '2026-12-22';
export const tomorrow = '2026-12-23';
export const locations = ['Cedar House', 'Lakeview Inn'];
export const roles = ['Owner', 'Receptionist', 'Housekeeping'];

export function roomList(site: number) {
  return Array.from({ length: site ? 8 : 12 }, (_, i) => ({
    number: 101 + site * 300 + Math.floor(i / 4) * 100 + (i % 4),
    type: ['Deluxe', 'Garden suite', 'Classic', 'Classic'][i % 4],
    capacity: i % 4 === 1 ? 4 : 2,
    rate: [320000, 460000, 250000, 250000][i % 4],
    dirty: i === 2 || i === 6,
    maintenance: i === 7,
  }));
}

export function seed(site: number) {
  const rooms = roomList(site);
  const names = site
    ? ['Dev Rao', 'Riya Das', 'Neha Shah', 'Rahul Sen', 'Kiran Das', 'Reva Jain']
    : [
        'Mohan Shah',
        'Ananya Rao',
        'Ketan Mehta',
        'Aarav Joshi',
        'Diya Kapoor',
        'Vikram Iyer',
        '',
        '',
        'Isha Patel',
        'Kabir Bose',
        'Mira Sen',
      ];
  const stays: Stay[] = [];
  names.forEach((name, i) => {
    if (!name) return;
    const arriving = [1, 2, 5].includes(i);
    const from = arriving ? day : '2026-12-21',
      to = [0, 4].includes(i) ? day : tomorrow;
    const total = rooms[i].rate * nights(from, to);
    stays.push({
      id: String(i),
      name,
      room: rooms[i],
      from,
      to,
      guests: 2,
      time: i === 2 ? '14:30' : i === 1 ? '15:00' : '17:00',
      total,
      due: arriving ? total : i === 0 ? 120000 : i === 3 ? 250000 : 0,
      status: arriving ? 'Confirmed' : 'In house',
    });
  });
  const previous = freezeShift({
    number: 1,
    actor: 'Receptionist',
    time: '08:00',
    expected: 800000,
    counted: 780000,
    items: [balance(stays[4], rooms[4].rate), ...rooms.filter((r) => r.dirty).map(cleaning)],
  });
  return {
    rooms,
    stays,
    history: [previous],
    reviews: new Map([[1, review()]]),
    resolved: new Map<string, { state: 'Ready' | 'Maintenance'; proof: string }>(),
    opening: 780000,
    cash: rooms[4].rate,

    shift: 2,
    log: [
      entry(
        2,
        'Receptionist',
        '09:15',
        'Payments',
        2,
        'Cash received · ' + names[4] + ' · ' + money(rooms[4].rate),
      ),
      entry(1, 'Receptionist', '08:00', 'Handover', 1, 'Morning shift closed · ₹200 short'),
    ],
    receipts: initialReceipts(site, stays, day),
  };
}
