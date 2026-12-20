import { ConfirmationService } from 'primeng/api';
import { money } from '../utils/stay';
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
  private confirmation = inject(ConfirmationService);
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
    const { room, rate, state, reason } = this;
    this.error = this.management.validate(room, rate, state, reason);
    if (this.error) return;
    const previous = this.management.readiness(room);
    const changes = [];
    if (previous !== state) changes.push(previous + ' → ' + state);
    if (room.rate !== Math.round((rate ?? 0) * 100))
      changes.push(money(room.rate) + ' → ' + money(Math.round((rate ?? 0) * 100)) + ' per night');
    const editor = this.modal().nativeElement;
    editor.close();
    const restore = () => {
      this.room = room;
      editor.showModal();
    };
    this.confirmation.confirm({
      header: 'Update room ' + room.number + '?',
      message: changes.join(' · ') + '. Reason: ' + reason.trim(),
      acceptLabel: 'Save changes',
      reject: restore,
      accept: () => {
        this.error = this.management.save(room, rate, state, reason);
        if (this.error) restore();
        else this.room = undefined;
      },
    });
  }
}
