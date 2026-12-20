import { FiltersService } from '../core/filters.service';
import { Component, inject } from '@angular/core';
import { HotelStore } from '../core/hotel.store';

import { Stays } from '../shared/stays';
import { MoneyPipe } from '../shared/money.pipe';
@Component({ selector: 'sp-payments', imports: [MoneyPipe, Stays], templateUrl: './payments.html' })
export class Payments {
  readonly store = inject(HotelStore);
  private filters = inject(FiltersService);
  get unpaid() {
    return this.filters.stays(
      'Payments',
      this.store.active.filter((s) => s.due),
    );
  }
}
