import { Component, computed, inject } from '@angular/core';
import { HotelStore } from '../core/hotel.store';
import { Navigation } from '../core/navigation';
import { Button } from '../shared/button';

@Component({
  selector: 'sp-demo-guide',
  imports: [Button],
  templateUrl: './demo-guide.html',
  styleUrl: './demo-guide.scss',
})
export class DemoGuide {
  readonly store = inject(HotelStore);
  readonly nav = inject(Navigation);
  readonly guide = computed(() => {
    this.store.revision();
    const d = this.store.data;
    const step = (description: string, page = '') => ({ description, page });
    if (this.store.cleaner)
      return step('Inspect the room, mark it ready, then return to the Owner profile.');
    if (this.store.site !== 0)
      return step(
        'Check Lakeview’s room 204 against Cedar House. Each hotel has its own drawer and room status.',
        'Rooms',
      );
    const outgoing = d.stays.find((s) => s.id === 'departure')!;
    const incoming = d.stays.find((s) => s.id === 'arrival')!;
    const restart = step('The sample path changed. Use Reset demo to replay the original scenario.');
    if (incoming.status === 'Cancelled') return restart;
    if (d.shift === 2) {
      if (!d.receipts.length) return step('Record ₹2,000 cash against Mohan’s ₹3,200 bill.', 'Payments');
      if (outgoing.due !== 120000 || d.cash !== 200000) return restart;
      return step(
        'Close shift 2 with ₹1,950 counted. Compare it with the expected ₹2,000.',
        'Shift handover',
      );
    }
    if (d.shift !== 3 || this.store.shortage !== 5000) return restart;
    if (outgoing.due === 120000)
      return step('Collect the remaining ₹1,200 by UPI. Use reference DEMO204.', 'Payments');
    if (outgoing.due || !d.receipts.some((r) => r.method === 'UPI' && r.amount === 120000))
      return restart;
    if (!d.reviews.get(2)?.seen.size)
      return step(
        'Open the settlement receipt and acknowledge the balance. The drawer is still ₹50 short.',
        'Shift handover',
      );
    if (outgoing.status === 'In house')
      return step('Check out Mohan to send room 204 for cleaning.', 'Payments');
    if (outgoing.room.dirty)
      return step(
        'Check-in is blocked. Review Arrivals, then open Cleaning and mark 204 ready.',
        'Arrivals',
      );
    if (incoming.status === 'Confirmed')
      return step('Check in Ketan now that room 204 is ready.', 'Arrivals');
    return step(
      'Review cleaning and check-in events. The ₹50 shortage remains. Switch to Lakeview Inn as Owner.',
      'Activity',
    );
  });
}
