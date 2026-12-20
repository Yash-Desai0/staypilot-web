import { Component, computed, input, model } from '@angular/core';
import { Room } from '../models/hotel';
@Component({
  selector: 'sp-room-type',
  template: ` <select aria-label="Room type" #select [value]="type()" (change)="type.set(select.value)">
    <option value="">All types</option>
    @for (item of types(); track item) {
      <option [value]="item">{{ item }}</option>
    }
  </select>`,
})
export class RoomType {
  readonly rooms = input.required<Room[]>();
  readonly type = model('');
  readonly types = computed(() => [...new Set(this.rooms().map((r) => r.type))].sort());
}
