import { Component, inject } from '@angular/core';
import { HotelStore } from '../core/hotel.store';

import { Stays } from '../shared/stays';
import { MoneyPipe } from '../shared/money.pipe';
@Component({ selector: 'sp-payments', imports: [MoneyPipe, Stays], templateUrl: './payments.html' })
export class Payments {
  readonly store = inject(HotelStore);
  get unpaid() {
    return this.store.active.filter((s) => s.due);
  }
}
