import { Clamp } from '../../shared/clamp';
import { FiltersService } from '../core/filters.service';
import { Component, computed, inject, linkedSignal } from '@angular/core';
import { HotelStore } from '../core/hotel.store';
import { visibleEvents } from '../utils/operations';
import { Button } from '../shared/button';
@Component({
  selector: 'sp-activity',
  imports: [Clamp, Button],
  templateUrl: './activity.html',
  styleUrl: './activity.scss',
})
export class Activity {
  readonly store = inject(HotelStore);
  private filters = inject(FiltersService);
  readonly events = computed(() => {
    this.store.revision();
    return visibleEvents(this.store.data.log, this.store.role, this.filters.read('Activity'));
  });
  readonly limit = linkedSignal(() => {
    this.events();
    return 20;
  });
  readonly shown = computed(() => this.events().slice(0, this.limit()));
  readonly icons = {
    'Front desk': 'calendar',
    Payments: 'wallet',
    Housekeeping: 'sparkles',
    Rooms: 'building',
    Handover: 'arrow-right-arrow-left',
  };
}
