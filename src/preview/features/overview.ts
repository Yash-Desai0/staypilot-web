import { FiltersService } from '../core/filters.service';
import { Component, inject } from '@angular/core';
import { HotelStore } from '../core/hotel.store';
import { Navigation } from '../core/navigation';

import { Button } from '../shared/button';
import { money } from '../utils/stay';
import { Stays } from '../shared/stays';
import { Charts } from './charts';
export const icons: Record<string, string> = {
  Rooms: 'M3 20V5m0 12h18v3m0-3v-5q0-2-2-2h-7v7M6 10h4v4H6z',
  Payments: 'M3 6h18v13H3zM3 10h18M7 15h3',

  Housekeeping: 'M10 3Q9 11 2 12q7 1 8 9 1-8 8-9-7-1-8-9M19 2v6m-3-3h6',

  Arrivals: 'M3 12h12l-4-4m4 4-4 4M15 4h5v16h-5',
  Departures: 'M4 12h17l-4-4m4 4-4 4M11 4H3v16h8',
};

@Component({ selector: 'sp-overview', imports: [Button, Stays, Charts], templateUrl: './overview.html' })
export class Overview {
  readonly store = inject(HotelStore);
  readonly nav = inject(Navigation);
  private filters = inject(FiltersService);
  get visibleStays() {
    return this.filters.stays(
      'Overview',
      this.nav.tab === 'Arrivals'
        ? this.store.arrivals
        : this.nav.tab === 'Departures'
          ? this.store.departures
          : this.store.active,
    );
  }
  readonly icons = icons;
  readonly money = money;
  get metricNotes() {
    const unpaid = this.store.active.filter((s) => s.due).length;
    return [
      Math.round((100 * this.store.active.length) / this.store.data.rooms.length) + '% occupancy',
      this.store.arrivals.length ? 'Next at ' + this.store.arrivals[0].time : 'All arrived',
      this.store.departures.filter((s) => !s.due).length + ' ready to leave',
      unpaid + ' unpaid ' + (unpaid === 1 ? 'stay' : 'stays'),
    ];
  }
  get metrics() {
    return [
      ['Rooms occupied', this.store.active.length + ' / ' + this.store.data.rooms.length, 'Rooms'],
      ['Arrivals', this.store.arrivals.length, 'Arrivals'],
      ['Departures', this.store.departures.length, 'Departures'],
      ['Outstanding', money(this.store.due), 'Payments'],
    ];
  }
}
