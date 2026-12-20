import { validText } from '../utils/validation';
import { inject, Injectable } from '@angular/core';
import { HotelStore } from './hotel.store';
import { Room } from '../models/hotel';
import { blocks } from '../utils/calendar';
import { money } from '../utils/stay';

export type Readiness = 'Ready' | 'Needs cleaning' | 'Maintenance';
@Injectable({ providedIn: 'root' })
export class RoomManagement {
  private store = inject(HotelStore);
  readiness(room: Room): Readiness {
    return room.maintenance ? 'Maintenance' : room.dirty ? 'Needs cleaning' : 'Ready';
  }
  restriction(room: Room) {
    const stays = this.store.data.stays.filter((s) => s.room === room && blocks(s));
    if (stays.some((s) => s.status === 'In house')) return 'Occupied rooms cannot change readiness.';
    if (stays.length) return 'Maintenance is blocked while this room has a reservation.';
    return '';
  }
  validate(room: Room, rate: number | null, state: Readiness, reason: string): string {
    if (!this.store.owner || !this.store.data.rooms.includes(room))
      return 'Only an owner can edit this hotel’s rooms.';
    if (!['Ready', 'Needs cleaning', 'Maintenance'].includes(state))
      return 'Choose a valid room status.';
    const paise = Math.round((rate ?? 0) * 100);
    if (!Number.isSafeInteger(paise) || paise < 1 || paise > 100000000 || paise / 100 !== rate)
      return 'Enter a nightly rate from ₹0.01 to ₹10,00,000 with up to two decimals.';
    const previous = this.readiness(room);
    if (previous === state && paise === room.rate)
      return 'Change the rate or room readiness before saving.';
    if (state !== previous) {
      const restriction = this.restriction(room);
      if (restriction && (state === 'Maintenance' || this.store.status(room) === 'Occupied'))
        return restriction;
    }
    if (!validText(reason)) return 'Enter a reason of 1 to 120 characters.';
    return '';
  }
  save(room: Room, rate: number | null, state: Readiness, reason: string) {
    const error = this.validate(room, rate, state, reason);
    if (error) return error;
    const previous = this.readiness(room);
    const paise = Math.round((rate ?? 0) * 100);
    const message =
      'Room ' +
      room.number +
      ' · ' +
      money(room.rate) +
      ' → ' +
      money(paise) +
      ' · ' +
      previous +
      ' → ' +
      state +
      ' · ' +
      reason.trim();
    room.rate = paise;
    room.maintenance = state === 'Maintenance';
    this.store.setDirty(room, state === 'Needs cleaning');
    this.store.record(message, 'Rooms', { feedback: 'Room ' + room.number + ' updated' });
    return '';
  }
}
