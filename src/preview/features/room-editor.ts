import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RoomManagement, Readiness } from '../core/room-management.service';
import { Room } from '../models/hotel';
import { Button } from '../shared/button';
import { Input } from '../shared/input';

@Component({
  selector: 'sp-room-editor',
  imports: [FormsModule, Button, Input],
  templateUrl: './room-editor.html',
})
export class RoomEditor {
  readonly management = inject(RoomManagement);
  readonly modal = viewChild.required<ElementRef<HTMLDialogElement>>('modal');
  room?: Room;
  rate: number | null = null;
  state: Readiness = 'Ready';
  reason = '';
  error = '';
  open(room: Room) {
    this.room = room;
    this.rate = room.rate / 100;
    this.reason = this.error = '';
    this.state = this.management.readiness(room);
    this.modal().nativeElement.showModal();
  }
  save() {
    if (!this.room) return;
    this.error = this.management.save(this.room, this.rate, this.state, this.reason);
    if (!this.error) this.modal().nativeElement.close();
  }
}
