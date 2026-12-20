import { Component, inject } from '@angular/core';
import { HotelStore } from '../core/hotel.store';
import { Navigation } from '../core/navigation';
import { DeskActions } from '../core/desk-actions.service';
import { Button } from '../shared/button';
import { FormsModule } from '@angular/forms';
import { MoneyPipe } from '../shared/money.pipe';
@Component({
  selector: 'sp-rooms',
  imports: [Button, FormsModule, MoneyPipe],
  templateUrl: './rooms.html',
})
export class Rooms {
  readonly store = inject(HotelStore);
  readonly nav = inject(Navigation);
  readonly actions = inject(DeskActions);
}
