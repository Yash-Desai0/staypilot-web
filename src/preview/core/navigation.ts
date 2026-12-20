import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { HotelStore } from './hotel.store';
export const groups = [
  { label: 'Dashboard', icon: 'th-large', items: ['Overview'] },
  { label: 'Front desk', icon: 'calendar', items: ['Reservations', 'Rooms'] },
  { label: 'Finance', icon: 'wallet', items: ['Payments', 'Shift handover'] },
  { label: 'Operations', icon: 'briefcase', items: ['Housekeeping', 'Activity'] },
];
export const slug = (name: string) => name.toLowerCase().replaceAll(' ', '-');
@Injectable({ providedIn: 'root' })
export class Navigation {
  private router = inject(Router);
  private store = inject(HotelStore);
  menu = false;
  tab = 'Arrivals';
  get page() {
    return (
      groups.flatMap((g) => g.items).find((p) => this.router.url.split('?')[0] === '/' + slug(p)) ??
      'Overview'
    );
  }
  go(name: string, filter = 'All') {
    this.menu = false;
    this.store.notice = '';
    this.store.roomFilter = filter;
    if (['Arrivals', 'Departures'].includes(name)) {
      this.tab = name;
      name = 'Overview';
    }
    void this.router.navigateByUrl('/' + slug(this.store.cleaner ? 'Housekeeping' : name));
    window.scrollTo(0, 0);
  }
}
