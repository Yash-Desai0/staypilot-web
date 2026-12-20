import { Component, inject } from '@angular/core';
import { HotelStore } from '../core/hotel.store';
import { Navigation } from '../core/navigation';
import { DeskActions } from '../core/desk-actions.service';
import { Button } from '../shared/button';
import { input } from '@angular/core';
import { Stay } from '../models/hotel';
import { MoneyPipe } from './money.pipe';
import { day } from '../data/fixtures';
@Component({
  selector: 'sp-stayactions',
  imports: [Button, MoneyPipe],
  templateUrl: './stay-actions.html',
})
export class StayActions {
  readonly store = inject(HotelStore);
  readonly nav = inject(Navigation);
  readonly actions = inject(DeskActions);
  readonly stay = input.required<Stay>();
  readonly day = day;
}
