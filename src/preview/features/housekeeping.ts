import { Component, inject, computed, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { interval, map } from 'rxjs';
import { HotelStore } from '../core/hotel.store';
import { DeskActions } from '../core/desk-actions.service';
import { FiltersService } from '../core/filters.service';
import { Button } from '../shared/button';
import { priority } from '../utils/operations';
import { clock } from '../utils/handover';
@Component({
  selector: 'sp-housekeeping',
  imports: [Button],
  templateUrl: './housekeeping.html',
  styleUrl: './housekeeping.scss',
})
export class Housekeeping {
  readonly store = inject(HotelStore);
  readonly actions = inject(DeskActions);
  private filters = inject(FiltersService);
  readonly now = toSignal(interval(15000).pipe(map(clock)), { initialValue: clock() });
  readonly urgentOnly = signal(false);
  readonly board = computed(() => {
    this.store.revision();
    const f = this.filters.read('Housekeeping'),
      now = this.now();
    const arrivals = new Map(this.store.arrivals.map((s) => [s.room, s.time]));
    const all = this.store.tasks.map((room) => {
      const arrival = arrivals.get(room);
      const label = priority(arrival, now);
      return { room, arrival, label, urgent: label === 'Arrival due' || label === 'Due within 1h' };
    });
    const tasks = all.filter(
      (t) =>
        this.filters.roomMatches(t.room, f) &&
        (!f.arrival || !!t.arrival === (f.arrival === 'Yes')) &&
        (!this.urgentOnly() || t.urgent),
    );
    const ready = this.store.data.log.filter(
      (e) =>
        e.category === 'Housekeeping' &&
        e.shift === this.store.data.shift &&
        (!this.store.cleaner || e.actor === this.store.role),
    );
    return { tasks, ready, urgent: all.filter((t) => t.urgent).length, total: all.length };
  });
}
