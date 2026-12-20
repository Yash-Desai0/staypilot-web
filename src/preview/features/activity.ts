import { FiltersService } from '../core/filters.service';
import { Component, inject } from '@angular/core';
import { HotelStore } from '../core/hotel.store';

@Component({
  selector: 'sp-activity',

  templateUrl: './activity.html',
})
export class Activity {
  readonly store = inject(HotelStore);
  private filters = inject(FiltersService);
  get events() {
    const f = this.filters.read('Activity');
    return this.store.data.log.filter(
      (row) =>
        (!f.search || row.toLowerCase().includes(f.search.toLowerCase())) &&
        (!f.role || row.endsWith(' · ' + f.role)),
    );
  }
}
