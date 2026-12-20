import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { calendarRows, offset } from '../shared/calendar';
import { Room, Stay } from './desk-api';

@Component({
  selector: 'sp-room-calendar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DatePipe],
  templateUrl: './calendar.html',
  styleUrl: './calendar.scss',
})
export class RoomCalendar {
  readonly rooms = input.required<Room[]>();
  readonly stays = input.required<Stay[]>();
  readonly start = input.required<string>();
  readonly today = input.required<string>();
  readonly guests = input.required<number>();
  readonly disabled = input.required<boolean>();
  readonly jump = output<string>();
  readonly book = output<{ room: Room; date: string }>();
  readonly inspect = output<Stay>();
  readonly dates = computed(() => Array.from({ length: 7 }, (_, i) => offset(this.start(), i)));
  readonly rows = computed(() =>
    calendarRows(
      this.rooms(),
      this.stays(),
      this.dates(),
      (room) => room.id,
      (stay) =>
        stay.status === 'CONFIRMED' || stay.status === 'CHECKED_IN'
          ? { key: stay.roomId, from: stay.arrival, to: stay.departure }
          : undefined,
    ),
  );
  move(days: number) {
    const date = offset(this.start(), days);
    if (date >= '1900-01-01' && date <= '9999-12-24') this.jump.emit(date);
  }
}
