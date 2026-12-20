import { Calendar } from './calendar';
import { Component, inject, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ReservationGrid } from './reservation-grid';
import Fuse from 'fuse.js';
import { HotelStore } from '../core/hotel.store';

import { Button } from '../shared/button';
import { Input } from '../shared/input';

import { Stays } from '../shared/stays';

@Component({
  imports: [Calendar, FormsModule, Button, Input, ReservationGrid, Stays],
  templateUrl: './reservations.html',
})
export class Reservations {
  readonly calendar = signal(false);
  private store = inject(HotelStore);

  readonly query = signal('');
  readonly filter = signal('All');
  readonly arrival = signal('');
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
    const term = this.query().trim(),
      status = this.filter(),
      date = this.arrival();
    const matches = !term
      ? this.source()
      : /^\d+$/.test(term)
        ? this.source().filter((s) => String(s.room.number).startsWith(term))
        : this.index()
            .search(term)
            .map((r) => r.item);
    return matches.filter(
      (s) => (status === 'All' || s.status === status) && (!date || s.from === date),
    );
  });
  clear() {
    this.query.set('');
    this.filter.set('All');
    this.arrival.set('');
  }
}
