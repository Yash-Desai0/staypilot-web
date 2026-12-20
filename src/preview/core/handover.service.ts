import { validText } from '../utils/validation';
import { inject, Injectable } from '@angular/core';
import { HotelStore } from './hotel.store';
import { ClosedShift, ShiftItem, review } from '../models/handover';
import { clock, freezeShift, tasks } from '../utils/handover';
import { money } from '../utils/stay';
@Injectable({ providedIn: 'root' })
export class HandoverService {
  private store = inject(HotelStore);
  private get allowed() {
    return ['Owner', 'Receptionist'].includes(this.store.role);
  }
  ticket() {
    const data = this.store.data;
    return {
      data,
      actor: this.store.role,
      revision: this.store.revision(),
      shift: data.shift,
      receipts: data.receipts.length,
    };
  }
  acknowledge(shift: ClosedShift, item: ShiftItem) {
    const data = this.store.data;
    if (!this.allowed || !data.history.includes(shift) || !shift.items.includes(item)) return;
    const seen = data.reviews.get(shift.number)!.seen;
    if (seen.has(item.id)) return;
    seen.set(item.id, 'Seen by ' + this.store.role + ' · ' + clock());
    this.store.record('Acknowledged · Shift ' + shift.number + ' · ' + item.label, 'Handover', {
      shift: shift.number,
      feedback: 'Shift ' + shift.number + ' · Item acknowledged',
    });
  }
  submit(
    ticket: ReturnType<HandoverService['ticket']>,
    value: number,
    shift?: ClosedShift,
    reason = '',
  ) {
    const store = this.store,
      d = store.data;
    if (
      !this.allowed ||
      ticket.actor !== store.role ||
      ticket.data !== d ||
      ticket.shift !== d.shift ||
      ticket.receipts !== d.receipts.length ||
      ticket.revision !== store.revision()
    )
      return 'Desk data changed. Reopen the dialog to review the latest figures.';
    if (!Number.isSafeInteger(value) || value < 0)
      return 'Enter a non-negative cash count with up to two decimal places.';
    if (shift) {
      if (
        !store.owner ||
        !d.history.includes(shift) ||
        shift.expected === shift.counted ||
        value !== shift.expected ||
        !validText(reason)
      )
        return 'Enter the matching amount and a reason of 1 to 120 characters.';
      const notes = d.reviews.get(shift.number)!;
      if (notes.recount) return 'Already recounted.';
      notes.recount = 'Owner · ' + clock() + ' · ' + money(value) + ' · ' + reason.trim();
      store.record(
        'Recount matched · Shift ' + shift.number + ' · ' + notes.recount + ' · Review carry-forward',
        'Handover',
        { shift: shift.number, feedback: 'Recount matched · Review carry-forward' },
      );
    } else {
      const closed = freezeShift({
        number: d.shift,
        actor: store.role,
        time: clock(),
        expected: store.drawer,
        counted: value,
        items: tasks(store.active, store.tasks),
      });
      d.history.unshift(closed);
      d.reviews.set(d.shift, review());
      d.opening = value;
      d.cash = 0;
      d.shift++;
      store.record(
        'Shift ' +
          closed.number +
          ' closed · Counted ' +
          money(value) +
          ' · Expected ' +
          money(closed.expected),
        'Handover',
        { shift: closed.number },
      );
    }
    return '';
  }
}
