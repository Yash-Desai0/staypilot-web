import { RoomEditor } from './room-editor';
import { RoomType } from '../shared/room-type';
import { Input } from '../shared/input';
import { Component, inject } from '@angular/core';
import { HotelStore } from '../core/hotel.store';
import { Navigation } from '../core/navigation';
import { DeskActions } from '../core/desk-actions.service';
import { Button } from '../shared/button';
import { FormsModule } from '@angular/forms';
import { MoneyPipe } from '../shared/money.pipe';
@Component({
  selector: 'sp-rooms',
  styleUrl: './rooms.scss',
  imports: [RoomEditor, RoomType, Input, Button, FormsModule, MoneyPipe],
  templateUrl: './rooms.html',
})
export class Rooms {
  type = '';
  query = '';
  get rooms() {
    return this.store.filteredRooms.filter(
      (r) => (!this.type || r.type === this.type) && String(r.number).includes(this.query.trim()),
    );
  }
  clear() {
    this.type = this.query = '';
    this.store.roomFilter = 'All';
  }

  readonly store = inject(HotelStore);
  readonly nav = inject(Navigation);
  readonly actions = inject(DeskActions);
}
