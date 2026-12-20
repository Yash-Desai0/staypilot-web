import { Clamp } from '../../shared/clamp';
import { Router, NavigationStart } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Component, inject, ElementRef, viewChild } from '@angular/core';
import { RoomType } from '../shared/room-type';
import { HotelStore } from '../core/hotel.store';
import { FormsModule } from '@angular/forms';
import { Navigation, groups } from '../core/navigation';
import { Filters, FiltersService } from '../core/filters.service';
import { pages } from '../models/page-tools';
import { DeskActions } from '../core/desk-actions.service';
import { Button } from '../shared/button';
import { Input } from '../shared/input';
import { Info } from '../shared/info';
@Component({
  selector: 'sp-page-header',
  imports: [Clamp, RoomType, FormsModule, Button, Input, Info],
  templateUrl: './page-header.html',
  styleUrl: './page-header.scss',
})
export class PageHeader {
  readonly hotel = inject(HotelStore);
  readonly nav = inject(Navigation);
  readonly actions = inject(DeskActions);
  readonly filters = inject(FiltersService);
  readonly drawer = viewChild.required<ElementRef<HTMLDialogElement>>('drawer');
  draft: Filters = {};
  constructor() {
    inject(Router)
      .events.pipe(takeUntilDestroyed())
      .subscribe((event) => {
        if (event instanceof NavigationStart && this.drawer().nativeElement.open)
          this.drawer().nativeElement.close();
      });
  }
  get scope() {
    return this.nav.page === 'Reservations' && this.filters.calendar() ? 'Calendar' : this.nav.page;
  }
  get meta() {
    return pages[this.scope];
  }
  get group() {
    return groups.find((g) => g.items.includes(this.nav.page))?.label;
  }
  get chips() {
    const values = this.filters.read(this.scope);
    return this.meta.fields.filter((f) => values[f.key]).map((f) => ({ ...f, value: values[f.key] }));
  }
  open() {
    this.draft = { ...this.filters.read(this.scope) };
    this.drawer().nativeElement.showModal();
  }
  apply() {
    this.filters.apply(this.scope, this.draft);
    this.drawer().nativeElement.close();
  }
  remove(key: string) {
    const values = { ...this.filters.read(this.scope) };
    delete values[key];
    this.filters.apply(this.scope, values);
  }
}
