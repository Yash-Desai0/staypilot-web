import { BillingService } from './billing.service';
import { Method } from '../models/billing';
import { parsePaise } from '../utils/billing';
import { ConfirmationService } from 'primeng/api';
import { FiltersService } from './filters.service';
import { overlaps } from '../utils/calendar';
import { inject, Injectable, signal } from '@angular/core';
import { Action, Room, Stay } from '../models/hotel';
import { day, tomorrow } from '../data/fixtures';
import { money, nights } from '../utils/stay';
import { Navigation } from './navigation';
import { HotelStore } from './hotel.store';
import { Preferences } from './preferences.service';
@Injectable({ providedIn: 'root' })
export class DeskActions {
  private confirmation = inject(ConfirmationService);
  private filters = inject(FiltersService);
  private store = inject(HotelStore);
  private nav = inject(Navigation);
  private prefs = inject(Preferences);
  readonly visible = signal(false);
  action: Action | '' = '';
  error = '';
  selected?: Stay;
  room?: Room;
  guest = '';
  guests = 1;
  from = day;
  to = tomorrow;
  time = '16:00';
  amount: number | null = null;
  reason = '';
  method: Method = 'Cash';
  private billing = inject(BillingService);
  private paymentKey = '';
  paymentText = '';
  get remaining() {
    const value = parsePaise(this.paymentText);
    return this.selected && value > 0 && value <= this.selected.due ? this.selected.due - value : null;
  }

  get available() {
    return this.store.data.rooms.filter(
      (r) =>
        !r.maintenance &&
        r.capacity >= this.guests &&
        !this.store.data.stays.some((s) => s.room === r && overlaps(s, this.from, this.to)),
    );
  }
  keepAvailableRoom() {
    if (this.room && !this.available.includes(this.room)) this.room = undefined;
  }
  get total() {
    return this.room ? this.room.rate * nights(this.from, this.to) : 0;
  }
  open(action: Action, s?: Stay, r?: Room) {
    if (action === 'Reset preview') {
      this.confirmation.confirm({
        header: action,
        message: 'Discard changes for both sample hotels and clear all filters?',
        accept: () => {
          this.store.reset();
          this.filters.clearAll();
          this.nav.go('Overview');
          this.store.notice = 'Demo data restored';
        },
      });
      return;
    }
    this.action = action;
    if (action === 'Record payment' && s) {
      this.paymentKey = crypto.randomUUID();
      this.paymentText = (s.due / 100).toFixed(2);
    }
    this.selected = s;
    this.room = r;
    this.error = '';
    this.reason = this.guest = '';
    this.method = 'Cash';
    this.from = day;
    this.to = tomorrow;
    this.guests = 1;
    this.time = '16:00';
    this.amount = s ? s.due / 100 : null;
    this.visible.set(true);
  }

  ready(room: Room) {
    if (this.prefs.options().confirmReady)
      this.confirmation.confirm({
        header: 'Mark room ' + room.number + ' ready?',
        message:
          'Confirm that cleaning and inspection are complete. This removes the room from housekeeping tasks.',
        accept: () => {
          if (this.store.data.rooms.includes(room) && room.dirty && this.store.role !== 'Receptionist')
            this.store.clean(room);
        },
      });
    else this.store.clean(room);
  }
  dismiss() {
    this.visible.set(false);
    this.paymentText = '';
    this.paymentKey = '';
    this.selected = undefined;
    this.room = undefined;
    this.guest = this.error = this.action = this.reason = '';
    this.amount = null;
    this.method = 'Cash';
  }
  submit() {
    const d = this.store.data,
      s = this.selected,
      r = this.room;
    const value = Math.round((this.amount ?? 0) * 100);
    const fail = (text: string) => {
      this.error = text;
    };
    let message: string = this.action;
    switch (this.action) {
      case 'New reservation':
        if (
          !this.guest.trim() ||
          !Number.isInteger(this.guests) ||
          this.guests < 1 ||
          this.from < day ||
          !(this.total > 0) ||
          !r ||
          !this.available.includes(r)
        )
          return fail('Check the name, stay dates, guest count and available room.');
        d.stays.unshift({
          name: this.guest.trim(),
          guests: this.guests,
          room: r,
          from: this.from,
          to: this.to,
          time: this.time,
          due: this.total,
          total: this.total,
          status: 'Confirmed',
        });
        this.nav.go('Reservations');
        message = 'Reservation confirmed · ' + this.guest.trim() + ' · ' + r.number;
        break;
      case 'Check in':
        if (!s || s.status !== 'Confirmed' || s.from !== day || this.store.status(s.room) !== 'Reserved')
          return fail('The room must be ready and vacant on arrival day.');
        s.status = 'In house';
        message = 'Checked in · ' + s.name;
        break;
      case 'Cancel reservation':
        if (!s || s.status !== 'Confirmed' || !this.reason.trim())
          return fail('Enter a cancellation reason.');
        s.status = 'Cancelled';
        message = 'Cancelled · ' + s.name + ' · ' + this.reason;
        break;
      case 'Record payment': {
        if (!s) return fail('Choose a stay.');
        const result = this.billing.collect({
          stay: s,
          amount: parsePaise(this.paymentText),
          method: this.method,
          reference: this.reason,
          key: this.paymentKey,
        });
        if ('error' in result) return fail(result.error);
        this.dismiss();
        return;
      }
      case 'Check out':
        if (!s || s.status !== 'In house' || s.due) return fail('Settle the balance first.');
        s.status = 'Checked out';
        s.room.dirty = true;
        message = 'Checked out · ' + s.name + ' · Cleaning requested for ' + s.room.number;
        break;
      case 'Owner recount':
        if (!this.store.owner || value !== d.expected || !this.reason.trim())
          return fail('Enter the matching amount and a reason.');
        d.recounted = true;
        message = 'Recount matched · ' + money(value) + ' · ' + this.reason + ' · Review carry-forward';
        break;
      case 'Close shift':
        if (this.amount === null || !Number.isSafeInteger(value) || value < 0)
          return fail('Enter the cash counted.');
        d.snapshot = [
          ...this.store.active
            .filter((x) => x.due)
            .map((stay) => ({
              stay,
              label: stay.name + ' · guest balance',
              before: money(stay.due),
              ack: '',
            })),
          ...this.store.tasks.map((room) => ({
            room,
            label: 'Room ' + room.number + ' · cleaning',
            before: 'Dirty',
            ack: '',
          })),
        ];
        d.expected = this.store.drawer;
        d.counted = d.opening = value;
        d.cash = 0;
        d.shift++;
        d.recounted = false;
        message = 'Shift closed · Counted ' + money(value) + ' · Expected ' + money(d.expected);
        break;
    }
    this.store.record(message);
    this.dismiss();
  }
}
