import { FiltersService } from '../core/filters.service';
import { Calendar } from './calendar';
import {
  Component,
  inject,
  signal,
  computed,
  ElementRef,
  viewChild,
  afterNextRender,
} from '@angular/core';

import { ReservationGrid } from './reservation-grid';
import Fuse from 'fuse.js';
import { HotelStore } from '../core/hotel.store';

import { Button } from '../shared/button';

import { Stays } from '../shared/stays';

@Component({
  styleUrl: './reservations.scss',
  imports: [Calendar, Button, ReservationGrid, Stays],
  templateUrl: './reservations.html',
})
export class Reservations {
  private filters = inject(FiltersService);
  readonly calendar = this.filters.calendar;
  private store = inject(HotelStore);

  private panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  // Seven grid columns require 853px before borders and rounding.
  readonly mobile = signal<boolean | undefined>(undefined);
  private observer?: ResizeObserver;
  constructor() {
    afterNextRender(() => {
      this.observer = new ResizeObserver(([entry]) => this.mobile.set(entry.contentRect.width < 860));
      this.observer.observe(this.panel().nativeElement);
    });
  }
  ngOnDestroy() {
    this.observer?.disconnect();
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
