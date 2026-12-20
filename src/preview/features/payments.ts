import { Clamp } from '../../shared/clamp';
import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HotelStore } from '../core/hotel.store';
import { FiltersService } from '../core/filters.service';
import { Stay } from '../models/hotel';
import { Button } from '../shared/button';
import { MoneyPipe } from '../shared/money.pipe';
import { BillDetails } from './bill-details';
import { ReceiptDialog } from './receipt';

@Component({
  selector: 'sp-payments',
  imports: [Clamp, DatePipe, Button, MoneyPipe, BillDetails, ReceiptDialog],
  templateUrl: './payments.html',
  styleUrl: './payments.scss',
})
export class Payments {
  readonly store = inject(HotelStore);
  private filters = inject(FiltersService);
  readonly tab = signal<'Bills' | 'Receipts'>('Bills');
  readonly status = signal('All');
  readonly focus = signal<Stay | undefined>(undefined);
  readonly ledger = computed(() => {
    this.store.revision();
    const data = this.store.data;
    const shift = data.receipts.filter((r) => r.shift === data.shift);
    const upi = shift.filter((r) => r.method === 'UPI').reduce((sum, r) => sum + r.amount, 0);
    const settled = data.stays.filter((s) => s.status === 'Checked out');
    const stays = this.filters.stays('Payments', [...this.store.active, ...settled]);
    const method = this.filters.read('Payments').method;
    const allowed = new Set(stays);
    const receipts = data.receipts.filter(
      (r) => allowed.has(r.stay) && (!method || r.method === method),
    );
    const matches = new Set(receipts.map((r) => r.stay));
    const bills = stays
      .filter((s) => !method || matches.has(s))
      .sort((a, b) => Number(!!b.due) - Number(!!a.due));
    return { bills, receipts, upi };
  });
  readonly bills = computed(() =>
    this.ledger().bills.filter((s) => this.status() === 'All' || (this.status() === 'Due') === !!s.due),
  );
  readonly selected = computed(() => {
    const current = this.focus();
    return current && this.bills().includes(current) ? current : this.bills()[0];
  });
  readonly history = computed(() => {
    this.store.revision();
    return this.store.data.receipts.filter((r) => r.stay === this.selected());
  });
  select(stay: Stay, details: HTMLElement) {
    this.focus.set(stay);
    if (window.matchMedia('(max-width:850px)').matches) details.scrollIntoView({ block: 'start' });
  }
}
