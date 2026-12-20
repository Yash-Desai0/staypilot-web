import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../feedback/toast.service';
import { DeskApi, Room, Search, Stay } from './desk-api';

export function hotelDate(offset = 0) {
  const now = new Date();
  now.setUTCDate(now.getUTCDate() + offset);
  return new Intl.DateTimeFormat('sv-SE', {timeZone: 'Asia/Kolkata'}).format(now);
}

type Panel = 'reserve' | 'edit' | 'cancel' | 'check-in';

@Component({
  selector: 'app-desk',
  templateUrl: './desk.html',
  styleUrl: './desk.scss',
  imports: [FormsModule, CurrencyPipe]
})
export class Desk implements OnInit {
  private readonly api = inject(DeskApi);
  readonly hotel = input.required<string>();
  readonly owner = input.required<boolean>();
  readonly expired = output<void>();
  readonly writing = output<boolean>();
  readonly rooms = signal<Room[]>([]);
  readonly stays = signal<Stay[]>([]);
  readonly busy = signal(false);
  readonly stale = signal(false);
  private readonly toast = inject(ToastService);
  readonly message = signal('');
  readonly available = computed(() => this.rooms().filter(r => r.available).length);
  readonly numbers = computed(() => new Map(this.rooms().map(r => [r.id, r.number])));
  readonly today = hotelDate();
  search: Search = {arrival: this.today, departure: hotelDate(1), guests: 1};
  applied = {...this.search};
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

  ngOnInit() { void this.refresh(); }

  get changed() {
    return this.search.arrival !== this.applied.arrival || this.search.departure !== this.applied.departure
      || this.search.guests !== this.applied.guests;
  }

  get nights() {
    return (Date.parse(this.applied.departure) - Date.parse(this.applied.arrival)) / 86400000;
  }

  async refresh() {
    const request = ++this.generation;
    this.busy.set(true);
    const query = {...this.search};
    try {
      const {rooms, stays} = await this.api.load(this.hotel(), query);
      if (request !== this.generation) return;
      this.applied = query;
      this.rooms.set(rooms);
      this.stays.set(stays);
      this.stale.set(false);
      this.updated = new Date().toLocaleTimeString('en-IN', {timeZone: 'Asia/Kolkata'});
    } catch (e) {
      if (request !== this.generation) return;
      this.stale.set(true);
      this.fail(e);
    } finally {
      if (request === this.generation) this.busy.set(false);
    }
  }

  choose(room: Room, panel: 'reserve' | 'edit') {
    this.reset();
    this.selectedRoom = room;
    this.panel = panel;
    this.capacity = room.capacity;
    this.rate = room.ratePaise / 100;
    this.readiness = room.readiness;
  }

  selectStay(stay: Stay, panel: 'cancel' | 'check-in') {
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
    this.message.set('');
  }

  private fail(e: unknown) {
    if (e instanceof HttpErrorResponse && (e.status === 401 || e.status === 403)) {
      this.rooms.set([]);
      this.stays.set([]);
      this.expired.emit();
      return;
    }
    if (!(e instanceof HttpErrorResponse)) {
      this.toast.show('error', 'Unable to confirm. Refresh before retrying.');
    }
  }

  async submit() {
    if (this.busy() || this.changed || this.stale()) return;
    const room = this.selectedRoom;
    const stay = this.selectedStay;
    const action = this.panel;
    this.busy.set(true);
    this.writing.emit(true);
    try {
      if (room && action === 'reserve') {
        await this.api.create(this.hotel(), {...this.applied, roomId: room.id,
          guestName: this.guest.trim(), arrivalTime: this.time});
      } else if (room && action === 'edit') {
        await this.api.edit(this.hotel(), room, {version:room.version, capacity:this.capacity,
          ratePaise:Math.round(this.rate * 100), readiness:this.readiness});
      } else if (stay && (action === 'cancel' || action === 'check-in')) {
        await this.api.change(this.hotel(), stay, action, this.reason.trim());
      } else return;
      this.reset();
      this.message.set({reserve:'Reservation confirmed.', edit:'Room updated.',
        cancel:'Reservation cancelled.', 'check-in':'Guest checked in.'}[action]);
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
