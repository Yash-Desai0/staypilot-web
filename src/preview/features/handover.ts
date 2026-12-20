import { FiltersService } from '../core/filters.service';
import { Component, inject } from '@angular/core';
import { HotelStore } from '../core/hotel.store';

import { DeskActions } from '../core/desk-actions.service';
import { Button } from '../shared/button';
import { money } from '../utils/stay';
@Component({ selector: 'sp-handover', imports: [Button], templateUrl: './handover.html' })
export class Handover {
  private filters = inject(FiltersService);
  get items() {
    const f = this.filters.read('Shift handover');
    return this.store.data.snapshot.filter(
      (row) =>
        (!f.item || Boolean(row.stay) === (f.item === 'Balance')) &&
        (!f.seen || Boolean(row.ack) === (f.seen === 'Seen')),
    );
  }

  readonly store = inject(HotelStore);
  readonly actions = inject(DeskActions);
  readonly money = money;
}
