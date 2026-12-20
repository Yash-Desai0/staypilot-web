import { TestBed } from '@angular/core/testing';
import { it, expect } from 'vitest';
import { HotelStore } from './hotel.store';
import { HandoverService } from './handover.service';
import { cleaning } from '../utils/handover';
function desk() {
  return { store: TestBed.inject(HotelStore), service: TestBed.inject(HandoverService) };
}
it('freezes amounts, carries cash and rejects repeated closures', () => {
  const { store, service } = desk(),
    ticket = service.ticket();
  expect(service.submit(ticket, 1099999)).toBe('');
  expect(service.submit(ticket, 1099999)).toBeTruthy();
  expect(store.drawer).toBe(1099999);
  const closed = store.data.history[0];
  expect(closed.expected).toBe(1100000);
  store.active[0].due = 0;
  expect(closed.items[0].before).toBe('₹1,200');
  expect(Object.isFrozen(closed.items[0])).toBe(true);
});
it('rejects stale receipt revisions, hotel changes, bad counts and cleaning roles', () => {
  const { store, service } = desk(),
    ticket = service.ticket();
  store.site = 1;
  expect(service.submit(ticket, 0)).toBeTruthy();
  store.site = 0;
  store.data.receipts.pop();
  expect(service.submit(ticket, 0)).toBeTruthy();
  for (const value of [-1, 0.1, NaN]) expect(service.submit(service.ticket(), value)).toBeTruthy();
  store.role = 'Housekeeping';
  expect(service.submit(service.ticket(), 0)).toBeTruthy();
  expect(store.data.shift).toBe(2);
});
it('requires owner evidence and preserves the historical opening', () => {
  const { store, service } = desk(),
    previous = store.data.history[0];
  store.role = 'Receptionist';
  expect(service.submit(service.ticket(), 800000, previous, 'Count')).toBeTruthy();
  store.role = 'Owner';
  expect(service.submit(service.ticket(), 800000, previous, ' ')).toBeTruthy();
  expect(service.submit(service.ticket(), 780000, previous, 'Count')).toBeTruthy();
  expect(service.submit(service.ticket(), 800000, previous, 'Count')).toBe('');
  expect(store.shortage).toBe(0);
  expect(store.data.opening).toBe(780000);
  expect(previous.counted).toBe(780000);
});
it('distinguishes repeated cleaning tasks in one room', () => {
  const { store } = desk(),
    room = store.tasks[0],
    old = cleaning(room);
  store.clean(room);
  store.setDirty(room, true);
  expect(cleaning(room).id).not.toBe(old.id);
  expect(store.data.resolved.has(old.id)).toBe(true);
});
