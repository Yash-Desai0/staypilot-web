import { Injectable, inject, signal } from '@angular/core';
import { toSignal, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BehaviorSubject, skip } from 'rxjs';
import { HotelStore } from './hotel.store';
import { pages } from '../models/page-tools';
import { Room, Stay } from '../models/hotel';

export type Filters = Record<string, string>;
type Saved = Record<string, Filters>;
const storageKey = 'staypilot.preview.filters.v1';
function load(): Saved {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(storageKey) ?? '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}
@Injectable({ providedIn: 'root' })
export class FiltersService {
  private hotel = inject(HotelStore);
  private state = new BehaviorSubject<Saved>(this.hotel.demo ? {} : load());
  private saved = toSignal(this.state, { requireSync: true });
  readonly calendar = signal(false);
  constructor() {
    if (this.hotel.demo) return;
    this.state.pipe(skip(1), takeUntilDestroyed()).subscribe((value) => {
      try {
        sessionStorage.setItem(storageKey, JSON.stringify(value));
      } catch {
        /* Memory remains available without storage. */
      }
    });
  }
  private key(page: string) {
    return [this.hotel.site, this.hotel.role, page].join('|');
  }
  private normalize(page: string, input: Filters) {
    const result: Filters = {};
    for (const f of pages[page]?.fields ?? []) {
      const raw = input?.[f.key];
      if (typeof raw !== 'string') continue;
      const val = raw.trim().slice(0, 80);
      if (!val || (f.options && !f.options.includes(val))) continue;
      if (f.kind === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(val)) continue;
      result[f.key] = val;
    }
    return result;
  }
  private normalized = new WeakMap<Filters, Filters>();
  read(page: string): Filters {
    const raw = this.saved()[this.key(page)];
    if (!raw || typeof raw !== 'object') return {};
    let value = this.normalized.get(raw);
    if (!value) {
      value = this.normalize(page, raw);
      this.normalized.set(raw, value);
    }
    return value;
  }
  apply(page: string, value: Filters) {
    const next = { ...this.state.value },
      clean = this.normalize(page, value);
    if (Object.keys(clean).length) next[this.key(page)] = clean;
    else delete next[this.key(page)];
    this.state.next(next);
  }
  clearAll() {
    this.state.next({});
    this.calendar.set(false);
  }
  roomMatches(room: Room, f: Filters) {
    return (!f.room || String(room.number).includes(f.room)) && (!f.type || room.type === f.type);
  }
  stays(page: string, items: Stay[]) {
    const f = this.read(page);
    return items.filter(
      (s) =>
        this.roomMatches(s.room, f) &&
        (!f.search || (s.name + ' ' + s.room.number).toLowerCase().includes(f.search.toLowerCase())),
    );
  }
}
