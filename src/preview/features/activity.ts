import { Component, inject } from '@angular/core';
import { HotelStore } from '../core/hotel.store';

import { Button } from '../shared/button';
import { FormsModule } from '@angular/forms';
import { Input } from '../shared/input';
@Component({
  selector: 'sp-activity',
  imports: [Button, FormsModule, Input],
  templateUrl: './activity.html',
})
export class Activity {
  readonly store = inject(HotelStore);
  query = '';
  get events() {
    return this.store.data.log.filter((row) =>
      row.toLowerCase().includes(this.query.trim().toLowerCase()),
    );
  }
}
