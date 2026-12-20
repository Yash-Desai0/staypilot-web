import { Injectable, signal } from '@angular/core';
import { day, locations, roles, seed } from '../data/fixtures';
import { Room } from '../models/hotel';
@Injectable({ providedIn: 'root' })
export class HotelStore {
  readonly revision = signal(0);
  readonly roles = roles;
  readonly locations = locations;
  notice = '';
  sites = [seed(0), seed(1)];
  site = 0;
  role = roles[0];

  get data() {
    return this.sites[this.site];
  }
  get cleaner() {
    return this.role === 'Housekeeping';
  }
  get owner() {
    return this.role === 'Owner';
  }
  get active() {
    return this.data.stays.filter((s) => s.status === 'In house');
  }
  get arrivals() {
    return this.data.stays
      .filter((s) => s.status === 'Confirmed' && s.from === day)
      .sort((a, b) => a.time.localeCompare(b.time));
  }
  get departures() {
    return this.active.filter((s) => s.to === day);
  }
  get tasks() {
    return this.data.rooms.filter((r) => r.dirty);
  }
  get due() {
    return this.active.reduce((a, s) => a + s.due, 0);
  }
  get drawer() {
    return this.data.opening + this.data.cash;
  }
  get shortage() {
    return this.data.recounted ? 0 : this.data.expected - this.data.counted;
  }
  roomFilter = 'All';
  get filteredRooms() {
    return this.data.rooms.filter(
      (room) => this.roomFilter === 'All' || this.status(room) === this.roomFilter,
    );
  }
  shortStatus(state: string) {
    if (state === 'Needs cleaning') return 'Cleaning';
    if (state === 'Maintenance') return 'Service';
    return state;
  }

  status(r: Room) {
    if (r.maintenance) return 'Maintenance';
    if (this.active.some((s) => s.room === r)) return 'Occupied';
    if (r.dirty) return 'Needs cleaning';
    return this.arrivals.some((s) => s.room === r) ? 'Reserved' : 'Available';
  }
  next(r: Room) {
    return this.arrivals.find((s) => s.room === r)?.time;
  }

  record(message: string) {
    this.revision.update((n) => n + 1);
    this.notice = message;
    this.data.log.unshift(message + ' · ' + this.role);
  }
  clean(r: Room) {
    r.dirty = false;
    this.record('Room ' + r.number + ' marked ready');
  }

  reset() {
    this.sites = [seed(0), seed(1)];
    this.revision.update((n) => n + 1);
  }
  acknowledge(item: { label: string; ack: string }) {
    item.ack = 'Seen by ' + this.role;
    this.record('Acknowledged · ' + item.label);
  }
}
