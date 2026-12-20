import { demoHotel } from '../data/demo';
import { Subject } from 'rxjs';
import { entry, Category } from '../models/activity';
import { cleaning, clock } from '../utils/handover';
import { Injectable, signal } from '@angular/core';
import { day, locations, roles, seed } from '../data/fixtures';
import { Room } from '../models/hotel';
@Injectable({ providedIn: 'root' })
export class HotelStore {
  readonly revision = signal(0);
  readonly roles = roles;
  readonly locations = locations;
  readonly notifications = new Subject<string>();
  readonly demo = new URLSearchParams(window.location.search).get('demo') === '204';
  private initialSites() {
    const create = this.demo ? demoHotel : seed;
    return [create(0), create(1)];
  }
  sites = this.initialSites();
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
    const last = this.data.history[0];
    return this.data.reviews.get(last.number)?.recount ? 0 : last.expected - last.counted;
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

  record(
    message: string,
    category: Category = 'Front desk',
    options: { shift?: number; room?: number; feedback?: string } = {},
  ) {
    const { shift = this.data.shift, room, feedback = message } = options;
    this.revision.update((n) => n + 1);
    this.notifications.next(feedback);
    this.data.log.unshift(
      entry(this.data.log.length + 1, this.role, clock(), category, shift, message, room),
    );
  }
  setDirty(r: Room, dirty: boolean) {
    if (r.dirty && !dirty) {
      this.data.resolved.set(cleaning(r).id, {
        state: r.maintenance ? 'Maintenance' : 'Ready',
        proof: this.role + ' · ' + clock(),
      });
      r.cycle = (r.cycle ?? 0) + 1;
    }
    r.dirty = dirty;
  }
  clean(r: Room) {
    if (
      !['Owner', 'Housekeeping'].includes(this.role) ||
      !this.data.rooms.includes(r) ||
      !r.dirty ||
      this.status(r) !== 'Needs cleaning'
    )
      return;
    this.setDirty(r, false);
    this.record('Room ' + r.number + ' marked ready', 'Housekeeping', { room: r.number });
  }

  reset() {
    this.sites = this.initialSites();
    this.revision.update((n) => n + 1);
  }
}
