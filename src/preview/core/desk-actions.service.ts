import { validDay, validTime, validText } from '../utils/validation';
import { ToastService } from '../../feedback/toast.service';
import { HandoverService } from './handover.service';
import { ClosedShift } from '../models/handover';
import { difference } from '../utils/handover';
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
  private toast = inject(ToastService);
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
  private handover = inject(HandoverService);
  private ticket = this.handover.ticket();
  recount?: ClosedShift;
  countText = '';
  get expected() {
    return this.recount?.expected ?? this.store.drawer;
  }
  get variance() {
    const n = parsePaise(this.countText);
    return Number.isSafeInteger(n) ? difference(this.expected, n) : '';
  }
  openRecount(shift: ClosedShift) {
    this.open('Owner recount');
    this.recount = shift;
  }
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
          this.toast.clear();
          this.toast.show('success', 'Demo data restored');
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
    this.ticket = this.handover.ticket();
    this.recount = undefined;
    this.countText = '';
    this.visible.set(true);
  }

  ready(room: Room) {
    const cycle = room.cycle,
      actor = this.store.role;
    if (this.prefs.options().confirmReady)
      this.confirmation.confirm({
        header: 'Mark room ' + room.number + ' ready?',
        message:
          'Confirm that cleaning and inspection are complete. This removes the room from housekeeping tasks.',
        accept: () => {
          if (room.cycle === cycle && actor === this.store.role) this.store.clean(room);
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
    this.countText = '';
    this.method = 'Cash';
  }
  submit() {
    const d = this.store.data,
      s = this.selected,
      r = this.room;

    const fail = (text: string) => {
      this.error = text;
    };
    if (
      !['Owner', 'Receptionist'].includes(this.store.role) ||
      this.ticket.actor !== this.store.role ||
      this.ticket.data !== d ||
      (s && !d.stays.includes(s)) ||
      (r && !d.rooms.includes(r))
    )
      return fail('Desk access changed. Reopen the action for this hotel.');
    let message: string = this.action;
    let feedback: string;
    switch (this.action) {
      case 'New reservation':
        if (!validText(this.guest, 80)) return fail('Enter a guest name of 1 to 80 characters.');
        if (!validDay(this.from) || !validDay(this.to) || this.from < day || this.to <= this.from)
          return fail('Use valid dates from today onward, with departure after arrival.');
        if (!validTime(this.time)) return fail('Enter a valid arrival time.');
        if (!Number.isInteger(this.guests) || this.guests < 1 || this.guests > 4)
          return fail('Enter a whole guest count from 1 to 4.');
        if (!r || !this.available.includes(r))
          return fail('Select an available room with enough capacity.');
        if (!Number.isSafeInteger(this.total) || this.total <= 0)
          return fail('Check the booking total.');
        d.stays.unshift({
          id: crypto.randomUUID(),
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
        feedback = 'Reservation confirmed';
        message = 'Reservation confirmed · ' + this.guest.trim() + ' · ' + r.number;
        break;
      case 'Check in':
        if (!s || s.status !== 'Confirmed' || s.from !== day || this.store.status(s.room) !== 'Reserved')
          return fail('The room must be ready and vacant on arrival day.');
        s.status = 'In house';
        feedback = 'Checked in';
        message = 'Checked in · ' + s.name;
        break;
      case 'Cancel reservation':
        if (!s || s.status !== 'Confirmed' || !validText(this.reason))
          return fail('Enter a cancellation reason of 1 to 120 characters.');
        s.status = 'Cancelled';
        feedback = 'Reservation cancelled';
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
        feedback = 'Checked out · Cleaning requested';
        message = 'Checked out · ' + s.name + ' · Cleaning requested for ' + s.room.number;
        break;
      case 'Owner recount':
      case 'Close shift': {
        if (this.action === 'Owner recount' && !this.recount) return fail('Select a closed shift.');
        const error = this.handover.submit(
          this.ticket,
          parsePaise(this.countText),
          this.recount,
          this.reason,
        );
        if (error) return fail(error);
        return this.dismiss();
      }
      default:
        return;
    }
    this.store.record(message, 'Front desk', {
      feedback: feedback + ' · Room ' + (s?.room.number ?? r?.number),
    });
    this.dismiss();
  }
}
