import { ReceiptDialog } from './receipt';
import { Clamp } from '../../shared/clamp';
import { Component, computed, inject, linkedSignal } from '@angular/core';
import { FiltersService } from '../core/filters.service';
import { HotelStore } from '../core/hotel.store';
import { DeskActions } from '../core/desk-actions.service';
import { HandoverService } from '../core/handover.service';
import { Button } from '../shared/button';
import { MoneyPipe } from '../shared/money.pipe';
import { difference, tasks } from '../utils/handover';
import { ClosedShift, ShiftItem } from '../models/handover';
@Component({
  selector: 'sp-handover',
  imports: [ReceiptDialog, Clamp, Button, MoneyPipe],
  templateUrl: './handover.html',
  styleUrl: './handover.scss',
})
export class Handover {
  readonly store = inject(HotelStore);
  readonly actions = inject(DeskActions);
  readonly service = inject(HandoverService);
  private filters = inject(FiltersService);
  readonly selected = linkedSignal({
    source: computed(() => {
      this.store.revision();
      return this.store.data.history[0];
    }),
    computation: (latest: ClosedShift) => latest,
  });
  readonly comparison = computed(() => {
    this.store.revision();
    const data = this.store.data,
      choice = this.selected();
    const shift = choice && data.history.includes(choice) ? choice : data.history[0];
    const review = data.reviews.get(shift.number)!;
    const live = new Map(tasks(this.store.active, this.store.tasks).map((row) => [row.id, row]));
    const f = this.filters.read('Shift handover');
    const match = (row: ShiftItem) => !f.item || f.item === row.type;
    const payments = new Map(
      data.receipts.filter((r) => !r.balance).map((r) => ['stay-' + r.stay.id, r]),
    );
    const items = shift.items.map((item) => {
      const now = live.get(item.id);
      live.delete(item.id);
      const resolution = data.resolved.get(item.id);
      const result = item.type === 'Balance' ? 'Settled' : (resolution?.state ?? 'Review needed');
      return {
        item,
        now: now?.before ?? result,
        closed: !now && (result === 'Settled' || result === 'Ready'),
        receipt: now ? undefined : payments.get(item.id),
        proof: now ? undefined : resolution?.proof,
        seen: review.seen.get(item.id),
      };
    });
    const rows = items.filter(
      (row) => match(row.item) && (!f.seen || Boolean(row.seen) === (f.seen === 'Seen')),
    );
    const added = f.seen ? [] : [...live.values()].filter(match);
    return { shift, review, rows, added, variance: difference(shift.expected, shift.counted) };
  });
}
