import { inject, Injectable } from '@angular/core';
import { HotelStore } from './hotel.store';
import { day } from '../data/fixtures';
import { Payment } from '../models/billing';
import { postPayment } from '../utils/billing';
import { money } from '../utils/stay';

@Injectable({ providedIn: 'root' })
export class BillingService {
  private store = inject(HotelStore);
  collect(input: Payment) {
    const result = postPayment(this.store.data, this.store.site, this.store.role, day, input);
    if ('receipt' in result && !result.replay) {
      const r = result.receipt;
      this.store.record(
        r.id +
          ' · ' +
          r.stay.name +
          ' · ' +
          r.method +
          ' · ' +
          money(r.amount) +
          ' received · ' +
          money(r.balance) +
          ' due',
        'Payments',
        { feedback: r.method + ' payment recorded · ' + r.id },
      );
    }
    return result;
  }
}
