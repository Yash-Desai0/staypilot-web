import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../feedback/toast.service';
import { DeskApi, Room, Search, Stay } from './desk-api';
import { RoomCalendar } from './calendar';
import { GuestBill } from '../billing/guest-bill';
import { arrivalClock, urgency } from '../operations/arrival';
import { offset, nights } from '../shared/calendar';

export function hotelDate(offset = 0) {
  const now = new Date();
  now.setUTCDate(now.getUTCDate() + offset);
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Kolkata' }).format(now);
}

type Panel = 'reserve' | 'edit' | 'cancel' | 'check-in' | 'details' | 'bill';

@Component({
  selector: 'app-desk',
  templateUrl: './desk.html',
  styleUrl: './desk.scss',
  imports: [FormsModule, CurrencyPipe, RoomCalendar, GuestBill],
})
export class Desk implements OnInit {
  readonly now = arrivalClock();
  readonly urgency = urgency;
  async returnToDesk() {
    this.reset();
    await this.refresh();
  }
  private readonly api = inject(DeskApi);
  readonly hotel = input.required<string>();
  readonly owner = input.required<boolean>();
  readonly writing = output<boolean>();
  readonly rooms = signal<Room[]>([]);
  readonly stays = signal<Stay[]>([]);
  readonly busy = signal(false);
  readonly stale = signal(false);
  private readonly toast = inject(ToastService);
  readonly query = signal('');
  readonly state = signal('');
  readonly filtered = computed(() => {
    const text = this.query().trim().toLowerCase();
    return this.rooms().filter(
      (room) =>
        (!this.state() || room.readiness === this.state()) &&
        (room.number + ' ' + room.label).toLowerCase().includes(text),
    );
  });
  readonly byId = computed(() => new Map(this.rooms().map((room) => [room.id, room])));
  readonly dayStays = computed(() =>
    this.stays().filter(
      (s) => s.arrival <= this.applied.arrival && s.departure >= this.applied.arrival,
    ),
  );
  readonly available = computed(() => this.rooms().filter((r) => r.available).length);
  readonly numbers = computed(() => new Map(this.rooms().map((r) => [r.id, r.number])));
  readonly today = hotelDate();
  search: Search = { arrival: this.today, departure: hotelDate(1), guests: 1 };
  applied = { ...this.search };
  updated = '';
  panel?: Panel;
  selectedRoom?: Room;
  selectedStay?: Stay;
  guest = '';
  time = '14:00';
  reason = '';
  capacity = 1;
  rate = 0;
  readiness: Room['readiness'] = 'READY';
  private generation = 0;

  ngOnInit() {
    void this.refresh();
  }

  get changed() {
    return (
      this.search.arrival !== this.applied.arrival ||
      this.search.departure !== this.applied.departure ||
      this.search.guests !== this.applied.guests
    );
  }

  get nights() {
    return nights(this.applied.arrival, this.applied.departure);
  }

  async jump(date: string, room?: Room) {
    if (this.busy() || this.panel || this.changed || this.stale()) return;
    this.search = { arrival: date, departure: offset(date, 1), guests: this.applied.guests };
    const loaded = await this.refresh();
    if (!loaded || !room) return;
    const current = this.byId().get(room.id);
    if (current?.available) this.choose(current, 'reserve');
    else this.toast.show('error', 'That room is no longer available. Choose another night.');
  }

  canCheckIn(stay: Stay) {
    const room = this.byId().get(stay.roomId);
    return (
      stay.status === 'CONFIRMED' &&
      stay.arrival === this.today &&
      room?.readiness === 'READY' &&
      !room.occupied
    );
  }

  async refresh() {
    const request = ++this.generation;
    this.busy.set(true);
    const query = { ...this.search };
    try {
      const { rooms, stays } = await this.api.load(this.hotel(), query);
      if (request !== this.generation) return;
      this.applied = query;
      this.rooms.set(rooms);
      this.stays.set(stays);
      this.stale.set(false);
      this.updated = new Date().toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata' });
      return true;
    } catch (e) {
      if (request !== this.generation) return;
      this.stale.set(true);
      this.fail(e);
    } finally {
      if (request === this.generation) this.busy.set(false);
    }
  }

  choose(room: Room, panel: 'reserve' | 'edit') {
    this.toast.dismissSuccesses();
    this.reset();
    this.selectedRoom = room;
    this.panel = panel;
    this.capacity = room.capacity;
    this.rate = room.ratePaise / 100;
    this.readiness = room.readiness;
  }

  selectStay(stay: Stay, panel: 'cancel' | 'check-in' | 'details' | 'bill') {
    this.toast.dismissSuccesses();
    this.reset();
    this.selectedStay = stay;
    this.panel = panel;
  }

  reset() {
    this.panel = undefined;
    this.selectedRoom = undefined;
    this.selectedStay = undefined;
    this.guest = '';
    this.reason = '';
    this.time = '14:00';
  }

  private fail(e: unknown) {
    if (e instanceof HttpErrorResponse && (e.status === 401 || e.status === 403)) {
      this.reset();
      this.rooms.set([]);
      this.stays.set([]);
      this.stale.set(true);
      return;
    }
    if (!(e instanceof HttpErrorResponse)) {
      this.toast.show('error', 'Unable to confirm. Refresh before retrying.');
    }
  }

  async submit() {
    if (this.busy() || this.changed || this.stale() || this.panel === 'details') return;
    const room = this.selectedRoom;
    const stay = this.selectedStay;
    const action = this.panel;
    this.busy.set(true);
    this.writing.emit(true);
    try {
      if (room && action === 'reserve') {
        await this.api.create(this.hotel(), {
          ...this.applied,
          roomId: room.id,
          guestName: this.guest.trim(),
          arrivalTime: this.time,
        });
      } else if (room && action === 'edit') {
        await this.api.edit(this.hotel(), room, {
          version: room.version,
          capacity: this.capacity,
          ratePaise: Math.round(this.rate * 100),
          readiness: this.readiness,
        });
      } else if (stay && (action === 'cancel' || action === 'check-in')) {
        await this.api.change(this.hotel(), stay, action, this.reason.trim());
      } else return;
      this.reset();
      this.toast.show(
        'success',
        {
          reserve: 'Reservation confirmed.',
          edit: 'Room updated.',
          cancel: 'Reservation cancelled.',
          'check-in': 'Guest checked in.',
        }[action],
      );
      await this.refresh();
    } catch (e) {
      this.fail(e);
      if (!(e instanceof HttpErrorResponse) || e.status !== 422) this.stale.set(true);
    } finally {
      this.busy.set(false);
      this.writing.emit(false);
    }
  }
}
