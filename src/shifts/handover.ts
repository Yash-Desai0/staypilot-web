import { Component, DestroyRef, OnInit, inject, input, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { PaymentApi, Receipt } from '../billing/payment-api';
import { ToastService } from '../feedback/toast.service';
import { money, parsePaise } from '../shared/money';
import { Comparison, Current, Item, ShiftApi, Summary } from './shift-api';

@Component({
  selector: 'sp-handover',
  imports: [FormsModule, DatePipe],
  templateUrl: './handover.html',
  styleUrl: './handover.scss',
})
export class Handover implements OnInit {
  readonly hotel = input.required<string>();
  readonly owner = input.required<boolean>();
  readonly writing = output<boolean>();
  readonly current = signal<Current | null>(null);
  readonly history = signal<Summary[]>([]);
  readonly comparison = signal<Comparison | null>(null);
  readonly receipt = signal<Receipt | null>(null);
  readonly busy = signal(false);
  readonly stale = signal(false);
  readonly more = signal(false);
  readonly money = money;
  readonly parse = parsePaise;
  private readonly api = inject(ShiftApi);
  private readonly bills = inject(PaymentApi);
  private readonly toast = inject(ToastService);
  private readonly life = inject(DestroyRef);
  count = '';
  confirming = false;
  recount = '';
  reason = '';
  reviewing = false;

  ngOnInit() {
    void this.refresh();
  }
  private clearReview() {
    this.receipt.set(null);
    this.reviewing = false;
    this.reason = '';
    this.recount = '';
  }
  private failed(e: unknown) {
    this.stale.set(true);
    this.confirming = false;
    if (e instanceof HttpErrorResponse && [401, 403].includes(e.status)) {
      this.current.set(null);
      this.comparison.set(null);
      this.history.set([]);
      this.clearReview();
    }
  }
  async refresh(selected = this.comparison()?.snapshot.id) {
    if (this.busy()) return;
    this.busy.set(true);
    this.confirming = false;
    try {
      const hotel = this.hotel();
      const [current, history] = await Promise.all([
        this.api.current(hotel),
        this.api.history(hotel),
      ]);
      const id = selected ?? history[0]?.id;
      const comparison = id ? await this.api.compare(hotel, id) : null;
      if (this.current()?.drawer.shiftId !== current.drawer.shiftId) this.count = '';
      this.current.set(current);
      const previous = this.history();
      const retained = previous.filter((row) => !history.some((next) => next.id === row.id));
      this.history.set([...history, ...retained]);
      this.more.set(retained.length ? this.more() : history.length === 20);
      this.comparison.set(comparison);
      this.clearReview();
      this.stale.set(false);
    } catch (e) {
      this.failed(e);
    } finally {
      this.busy.set(false);
    }
  }
  async older() {
    if (this.busy()) return;
    this.busy.set(true);
    try {
      const rows = await this.api.history(this.hotel(), this.history().at(-1)?.closeEvent);
      this.history.update((h) => [...h, ...rows]);
      this.more.set(rows.length === 20);
    } catch (e) {
      this.failed(e);
    } finally {
      this.busy.set(false);
    }
  }
  async showReceipt(item: Item) {
    if (this.busy() || !item.receiptId) return;
    this.busy.set(true);
    try {
      const bill = await this.bills.load(this.hotel(), item.resourceId);
      const receipt = bill.receipts.find((r) => r.id === item.receiptId);
      if (!receipt) this.toast.show('error', 'Receipt unavailable. Refresh the handover.');
      this.receipt.set(receipt ?? null);
    } catch (e) {
      this.failed(e);
    } finally {
      this.busy.set(false);
    }
  }
  close() {
    const drawer = this.current()?.drawer;
    const amount = parsePaise(this.count);
    if (this.stale() || this.busy() || !drawer || !Number.isSafeInteger(amount)) return;
    if (!this.confirming) {
      this.confirming = true;
      return;
    }
    return this.write(
      async () => (await this.api.close(this.hotel(), drawer, amount)).closedId,
      'Shift closed.',
    );
  }
  acknowledge(item: Item) {
    return this.write(async () => {
      await this.api.acknowledge(this.hotel(), item.id);
    }, 'Item acknowledged.');
  }
  review(item: Item) {
    const amount = parsePaise(this.recount);
    if (
      !this.owner() ||
      !this.reason.trim() ||
      amount !== this.comparison()?.snapshot.expectedPaise
    ) {
      this.toast.show('error', 'Enter the expected cash amount and a reason.');
      return;
    }
    return this.write(async () => {
      await this.api.recount(this.hotel(), item.id, amount, this.reason.trim());
    }, 'Recount recorded. Review carry-forward.');
  }
  private async write(action: () => Promise<string | void>, message: string) {
    if (this.busy() || this.stale()) return;
    this.busy.set(true);
    this.writing.emit(true);
    try {
      const id = await action();
      if (this.life.destroyed) return;
      this.toast.show('success', message);
      this.busy.set(false);
      await this.refresh(id || undefined);
    } catch (e) {
      this.failed(e);
    } finally {
      this.busy.set(false);
      if (!this.life.destroyed) this.writing.emit(false);
    }
  }
}
