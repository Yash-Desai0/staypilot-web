import { FiltersService } from '../core/filters.service';
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { HotelStore } from './hotel.store';
import { previewQuery } from './preview-mode';
export const groups = [
  { label: 'Dashboard', icon: 'th-large', items: ['Overview'] },
  { label: 'Front desk', icon: 'calendar', items: ['Reservations', 'Rooms'] },
  { label: 'Finance', icon: 'wallet', items: ['Payments', 'Shift handover'] },
  { label: 'Operations', icon: 'briefcase', items: ['Housekeeping', 'Activity'] },
];
export const slug = (name: string) => name.toLowerCase().replaceAll(' ', '-');
const pagesByPath = new Map(
  groups.flatMap((g) => g.items).map((page) => ['/' + slug(page), page] as const),
);
@Injectable({ providedIn: 'root' })
export class Navigation {
  private filters = inject(FiltersService);
  private router = inject(Router);
  private store = inject(HotelStore);
  menu = false;
  tab = 'Arrivals';
  get page() {
    return pagesByPath.get(this.router.url.split(/[?#]/)[0]) ?? 'Overview';
  }
  go(name: string, filter?: string) {
    this.menu = false;
    if (name === 'Rooms' && filter) this.filters.apply('Rooms', { status: filter });
    if (['Arrivals', 'Departures'].includes(name)) {
      this.tab = name;
      name = 'Overview';
    }
    void this.router.navigateByUrl(
      '/' + slug(this.store.cleaner ? 'Housekeeping' : name) + previewQuery,
    );
    window.scrollTo(0, 0);
  }
}
