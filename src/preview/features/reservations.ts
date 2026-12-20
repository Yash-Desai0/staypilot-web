import { FiltersService } from '../core/filters.service';
import { Calendar } from './calendar';
import { Component, inject, signal, computed } from '@angular/core';

import { ReservationGrid } from './reservation-grid';
import Fuse from 'fuse.js';
import { HotelStore } from '../core/hotel.store';

import { Button } from '../shared/button';

import { Stays } from '../shared/stays';

@Component({
  imports: [Calendar, Button, ReservationGrid, Stays],
  templateUrl: './reservations.html',
})
export class Reservations {
  private filters = inject(FiltersService);
  readonly calendar = this.filters.calendar;
  private store = inject(HotelStore);

  private media = window.matchMedia('(max-width: 850px)');
  readonly mobile = signal(this.media.matches);
  private resize = () => this.mobile.set(this.media.matches);
  constructor() {
    this.media.addEventListener('change', this.resize);
  }
  ngOnDestroy() {
    this.media.removeEventListener('change', this.resize);
  }
  private source = computed(() => {
    this.store.revision();
    return this.store.data.stays.slice();
  });
  private index = computed(
    () => new Fuse(this.source(), { keys: ['name'], threshold: 0.32, ignoreLocation: true }),
  );
  readonly rows = computed(() => {
    const { search: term, status, arrival: date, type } = this.filters.read('Reservations');
    const matches = !term
      ? this.source()
      : /^\d+$/.test(term)
        ? this.source().filter((s) => String(s.room.number).startsWith(term))
        : this.index()
            .search(term)
            .map((r) => r.item);
    return matches.filter(
      (s) =>
        (!type || s.room.type === type) &&
        (!status || s.status === status) &&
        (!date || s.from === date),
    );
  });
}
