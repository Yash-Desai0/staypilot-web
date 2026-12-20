import { FiltersService } from '../core/filters.service';
import { RoomEditor } from './room-editor';

import { Component, inject } from '@angular/core';
import { HotelStore } from '../core/hotel.store';
import { Navigation } from '../core/navigation';
import { DeskActions } from '../core/desk-actions.service';
import { Button } from '../shared/button';

import { MoneyPipe } from '../shared/money.pipe';
@Component({
  selector: 'sp-rooms',
  styleUrl: './rooms.scss',
  imports: [RoomEditor, Button, MoneyPipe],
  templateUrl: './rooms.html',
})
export class Rooms {
  private filters = inject(FiltersService);
  get rooms() {
    const f = this.filters.read(this.nav.page);
    const tasks = this.nav.page === 'Housekeeping';
    return (tasks ? this.store.tasks : this.store.data.rooms).filter(
      (r) =>
        this.filters.roomMatches(r, f) &&
        (!f.status || this.store.status(r) === f.status) &&
        (!f.arrival || Boolean(this.store.next(r)) === (f.arrival === 'Yes')),
    );
  }
  readonly store = inject(HotelStore);
  readonly nav = inject(Navigation);
  readonly actions = inject(DeskActions);
}
