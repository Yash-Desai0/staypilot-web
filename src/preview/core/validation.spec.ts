import { TestBed } from '@angular/core/testing';
import { ConfirmationService } from 'primeng/api';
import { expect, it, vi } from 'vitest';
import { Navigation } from './navigation';
import { HotelStore } from './hotel.store';
import { DeskActions } from './desk-actions.service';
import { RoomManagement } from './room-management.service';
import { money } from '../utils/stay';
import { parsePaise, postPayment } from '../utils/billing';
import { day } from '../data/fixtures';
import { HandoverService } from './handover.service';

function desk() {
  TestBed.configureTestingModule({
    providers: [ConfirmationService, { provide: Navigation, useValue: { go: vi.fn() } }],
  });
  const store = TestBed.inject(HotelStore),
    actions = TestBed.inject(DeskActions);
  const room = store.data.rooms[11];
  actions.open('New reservation', undefined, room);
  actions.guest = 'Mohan';
  return { actions, store, room };
}
it.each([
  ['blank name', { guest: '   ' }],
  ['81 characters', { guest: 'A'.repeat(81) }],
  ['past', { from: '2026-12-21' }],
  ['same day', { to: day }],
  ['reversed dates', { to: '2026-12-21' }],
  ['nonexistent date', { to: '2027-02-29' }],
  ['invalid time', { time: '25:70' }],
  ['missing time', { time: '' }],
  ['fraction', { guests: 1.5 }],
  ['negative', { guests: -1 }],
  ['zero', { guests: 0 }],
  ['over capacity', { guests: 3 }],
] as const)('rejects %s without mutation', (_, patch) => {
  const { actions, store } = desk();
  Object.assign(actions, patch);
  actions.submit();
  expect(actions.error).not.toBe('');
  expect(store.data.stays).toHaveLength(9);
  expect(store.data.log).toHaveLength(2);
});
it('accepts an 80 character trimmed name, exact capacity and midnight once', () => {
  const { actions, store } = desk();
  actions.guest = '  ' + 'N'.repeat(80) + '  ';
  actions.guests = 2;
  actions.time = '00:00';
  actions.submit();
  actions.submit();
  expect(store.data.stays).toHaveLength(10);
  expect(store.data.stays[0].name).toHaveLength(80);
  expect(store.data.log).toHaveLength(3);
});
it('rejects stale cancellation after a hotel switch', () => {
  const { actions, store } = desk();
  const stay = store.arrivals[0];
  actions.open('Cancel reservation', stay);
  actions.reason = 'Change dates';
  store.site = 1;
  actions.submit();
  expect(stay.status).toBe('Confirmed');
  expect(store.data.log).toHaveLength(2);
});
it('rejects checkout from a housekeeping session', () => {
  const { actions, store } = desk();
  const stay = store.active.find((s) => !s.due)!;
  store.role = 'Housekeeping';
  actions.open('Check out', stay);
  actions.submit();
  expect(stay.status).toBe('In house');
  expect(store.tasks).toHaveLength(2);
});
it('rejects a reservation submitted by a different actor', () => {
  const { actions, store } = desk();
  store.role = 'Receptionist';
  actions.submit();
  expect(store.data.stays).toHaveLength(9);
});
it('protects a dirty room and rejects duplicate checkout', () => {
  const { store, actions } = desk();
  const incoming = store.arrivals[0];
  actions.open('Check in', incoming);
  actions.submit();
  expect(incoming.status).toBe('Confirmed');
  const stay = store.active.find((s) => !s.due)!;
  for (let i = 0; i < 2; i++) {
    actions.open('Check out', stay);
    actions.submit();
  }
  expect(store.tasks).toHaveLength(3);
  expect(store.data.log).toHaveLength(3);
});
it('room price boundaries preserve an existing bill', () => {
  const { room, store } = desk(),
    management = TestBed.inject(RoomManagement);
  for (const amount of [-1, 0, 0.001, 1000000.01, Infinity, NaN])
    expect(management.validate(room, amount, 'Ready', 'Update')).toBeTruthy();
  expect(management.save(room, 0.01, 'Ready', 'Update')).toBe('');
  expect(management.save(room, 1000000, 'Ready', 'Update')).toBe('');
  expect(management.validate(room, 20, 'Ready', '   ')).toBeTruthy();
  const guest = store.active[0],
    before = guest.total;
  expect(management.save(guest.room, 10, 'Ready', 'Rate change')).toBe('');
  expect(guest.total).toBe(before);
});
it('preserves the final paise near the safe integer boundary', () => {
  const value = parsePaise('90071992547409.91');
  expect(money(value)).toBe('₹9,00,71,99,25,47,409.91');
});
it('rejects an overlong UPI reference before creating a receipt', () => {
  const { store } = desk();
  const result = postPayment(store.data, 0, 'Owner', day, {
    key: 'long',
    method: 'UPI',
    reference: 'X'.repeat(121),
    amount: 1,
    stay: store.active[0],
  });
  expect(result).toHaveProperty('error');
  expect(store.due).toBe(370000);
});
it('ignores repeated acknowledgements without settling a discrepancy', () => {
  const { store } = desk(),
    service = TestBed.inject(HandoverService),
    shift = store.data.history[0];
  service.acknowledge(shift, shift.items[0]);
  service.acknowledge(shift, shift.items[0]);
  expect(store.data.log).toHaveLength(3);
  expect(store.shortage).toBe(20000);
});

it('refuses a stay from another hotel even when the action opens at the current desk', () => {
  const { actions, store } = desk();
  const guest = store.sites[1].stays[1];
  actions.open('Cancel reservation', guest);
  actions.reason = 'Change';
  actions.submit();
  expect(guest.status).toBe('Confirmed');
});
it('rejects overlong change reasons across modules', () => {
  const { actions, store, room } = desk(),
    long = 'x'.repeat(121);
  const stay = store.arrivals[0];
  actions.open('Cancel reservation', stay);
  actions.reason = long;
  actions.submit();
  expect.soft(stay.status).toBe('Confirmed');
  const management = TestBed.inject(RoomManagement);
  expect.soft(management.validate(room, 2300, 'Ready', long)).toBeTruthy();
  const service = TestBed.inject(HandoverService);
  expect.soft(service.submit(service.ticket(), 800000, store.data.history[0], long)).toBeTruthy();
});
it('keeps financial and inventory data unchanged after an invalid status', () => {
  const { room } = desk();
  const service = TestBed.inject(RoomManagement);
  expect(service.save(room, 3400, 'Unknown' as never, 'Invalid input')).toBeTruthy();
  expect(room.rate).toBe(250000);
});
it('rejects unrepresentable calendar years', () => {
  const { actions } = desk();
  actions.to = '10000-01-01';
  actions.submit();
  expect(actions.error).toBeTruthy();
});
