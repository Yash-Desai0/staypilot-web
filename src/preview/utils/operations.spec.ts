import { it, expect } from 'vitest';
import { priority, visibleEvents } from './operations';
import { HotelStore } from '../core/hotel.store';
it('alerts at 60 minutes through overdue arrival', () => {
  expect(priority('15:01', '14:00')).toBe('Later today');
  expect(priority('15:00', '14:00')).toBe('Due within 1h');
  expect(priority('13:59', '14:00')).toBe('Arrival due');
  expect(priority(undefined, '14:00')).toBe('Routine');
});
it('rejects unauthorized, cross-property and repeated ready actions', () => {
  const store = new HotelStore(),
    r = store.tasks[0];
  store.role = 'Receptionist';
  store.clean(r);
  expect(r.dirty).toBe(true);
  store.role = 'Housekeeping';
  store.clean(store.sites[1].rooms[2]);
  expect(store.sites[1].rooms[2].dirty).toBe(true);
  store.clean(r);
  store.clean(r);
  expect(store.data.log).toHaveLength(3);
  expect(store.data.log[0]).toMatchObject({
    category: 'Housekeeping',
    room: 103,
    shift: 2,
    actor: 'Housekeeping',
  });
});
it('applies access before combined activity filters', () => {
  const store = new HotelStore();
  store.clean(store.tasks[0]);
  const log = store.data.log;
  expect(visibleEvents(log, 'Housekeeping', {})).toHaveLength(0);
  expect(visibleEvents(log, 'Receptionist', {})).toHaveLength(2);
  expect(
    visibleEvents(log, 'Owner', { category: 'Housekeeping', role: 'Owner', search: 'ROOM 103' }),
  ).toHaveLength(1);
  expect(visibleEvents(log, 'Owner', { role: 'Receptionist', search: '103' })).toHaveLength(0);
});
