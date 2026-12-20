import { FiltersService } from '../core/filters.service';
import {
  afterNextRender,
  Injector,
  ElementRef,
  viewChild,
  Component,
  computed,
  inject,
  input,
  signal,
} from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HotelStore } from '../core/hotel.store';
import { DeskActions } from '../core/desk-actions.service';
import { Button } from '../shared/button';
import { Input } from '../shared/input';

import { StayActions } from '../shared/stay-actions';
import { MoneyPipe } from '../shared/money.pipe';
import { day } from '../data/fixtures';
import { Stay, Room } from '../models/hotel';
import { timeline, offset } from '../utils/calendar';

@Component({
  selector: 'sp-calendar',
  imports: [Button, Input, StayActions, FormsModule, DatePipe, MoneyPipe],
  templateUrl: './calendar.html',
  styleUrl: './calendar.scss',
})
export class Calendar {
  private injector = inject(Injector);
  private details = viewChild<ElementRef<HTMLElement>>('details');
  select(stay: Stay) {
    this.focus.set(stay);
    afterNextRender(() => this.details()?.nativeElement.scrollIntoView({ block: 'nearest' }), {
      injector: this.injector,
    });
  }
  readonly store = inject(HotelStore);
  readonly actions = inject(DeskActions);
  readonly mobile = input.required<boolean>();
  readonly today = day;
  readonly start = signal(offset(day, -1));
  private filters = inject(FiltersService);
  readonly focus = signal<Stay | undefined>(undefined);
  readonly length = computed(() => (this.mobile() ? 3 : 7));
  readonly dates = computed(() =>
    Array.from({ length: this.length() }, (_, i) => offset(this.start(), i)),
  );
  readonly rows = computed(() => {
    this.store.revision();
    const { rooms, stays } = this.store.data;
    const activeFilters = this.filters.read('Calendar');
    return timeline(
      rooms.filter((room) => this.filters.roomMatches(room, activeFilters)),
      stays,
      this.dates(),
    );
  });
  readonly selected = computed(() => {
    const stay = this.focus();
    return this.rows().some((row) => row.bars.some((bar) => bar.stay === stay)) ? stay : undefined;
  });
  pick(event: Event) {
    const input = event.target as HTMLInputElement;
    this.jump(input.value);
    input.value = this.start();
  }
  move(delta: number) {
    this.jump(offset(this.start(), delta));
  }
  jump(date: string) {
    if (date >= '1900-01-01' && date <= '9999-12-24' && date.length === 10) {
      this.start.set(date);
      this.focus.set(undefined);
    }
  }
  book(room: Room, date: string) {
    this.focus.set(undefined);
    this.actions.open('New reservation', undefined, room);
    this.actions.from = date;
    this.actions.to = offset(date, 1);
  }
}
