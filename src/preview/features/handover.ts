import { Component, inject } from '@angular/core';
import { HotelStore } from '../core/hotel.store';

import { DeskActions } from '../core/desk-actions.service';
import { Button } from '../shared/button';
import { money } from '../utils/stay';
@Component({ selector: 'sp-handover', imports: [Button], templateUrl: './handover.html' })
export class Handover {
  readonly store = inject(HotelStore);
  readonly actions = inject(DeskActions);
  readonly money = money;
}
