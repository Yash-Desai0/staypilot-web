import { Component, DestroyRef, OnInit, inject, input, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../feedback/toast.service';
import { OperationsApi } from '../operations/operations-api';
import { Stay } from '../reservations/desk-api';
import { money, parsePaise } from '../shared/money';
import { Bill, Payment, PaymentApi } from './payment-api';

@Component({
  selector: 'sp-guest-bill',
  imports: [FormsModule, DatePipe],
  templateUrl: './guest-bill.html',
  styleUrl: './guest-bill.scss',
})
export class GuestBill implements OnInit {
  readonly hotel = input.required<string>();
  readonly stay = input.required<Stay>();
  readonly room = input.required<string>();
  readonly close = output<void>();
  readonly refreshDesk = output<void>();
  readonly confirmingCheckout = signal(false);
  private readonly operations = inject(OperationsApi);
  readonly writing = output<boolean>();
  readonly bill = signal<Bill | null>(null);
  readonly busy = signal(false);
  readonly pending = signal<{ key: string; payment: Payment } | null>(null);
  readonly uncertain = signal(false);
  readonly money = money;
  readonly selected = signal<string | null>(null);
  private readonly api = inject(PaymentApi);
  private readonly toast = inject(ToastService);
  private readonly lifecycle = inject(DestroyRef);
  amount = '';
  method: Payment['method'] = 'CASH';
  reference = '';

  ngOnInit() {
    void this.refresh();
  }
  async checkout() {
    if (this.busy() || this.bill()?.duePaise !== 0 || this.stay().status !== 'CHECKED_IN') return;
    if (!this.confirmingCheckout()) {
      this.confirmingCheckout.set(true);
      return;
    }
    this.busy.set(true);
    this.writing.emit(true);
    try {
      await this.operations.checkout(this.hotel(), this.stay().id, this.stay().version);
      if (this.lifecycle.destroyed) return;
      this.toast.show('success', 'Guest checked out. Cleaning task created.');
      this.refreshDesk.emit();
    } catch {
      // Re-read the stay before offering another checkout after an uncertain response.
      if (!this.lifecycle.destroyed) this.refreshDesk.emit();
    } finally {
      this.busy.set(false);
      this.confirmingCheckout.set(false);
      if (!this.lifecycle.destroyed) this.writing.emit(false);
    }
  }
  async refresh(preserve = false) {
    this.busy.set(true);
    try {
      const bill = await this.api.load(this.hotel(), this.stay().id);
      this.bill.set(bill);
      if (!preserve) {
        this.amount = (bill.duePaise / 100).toFixed(2);
        this.reference = '';
        this.method = 'CASH';
      }
    } catch {
      this.bill.set(null);
    } finally {
      this.busy.set(false);
    }
  }

  review() {
    const bill = this.bill();
    if (!bill || this.pending() || this.busy() || this.stay().status !== 'CHECKED_IN') return;
    const amountPaise = parsePaise(this.amount);
    if (!Number.isSafeInteger(amountPaise) || amountPaise <= 0 || amountPaise > bill.duePaise) {
      this.toast.show(
        'error',
        'Enter a positive amount within the balance, with up to two decimals.',
      );
      return;
    }
    const reference = this.method === 'UPI' ? this.reference.trim() : '';
    if (this.method === 'UPI' && (!reference || reference.length > 120)) {
      this.toast.show('error', 'Enter a UPI reference of 1 to 120 characters.');
      return;
    }
    this.pending.set({
      key: crypto.randomUUID(),
      payment: { amountPaise, method: this.method, reference },
    });
  }

  async confirm() {
    const request = this.pending();
    if (!request || this.busy()) return;
    this.busy.set(true);
    this.writing.emit(true);
    try {
      const receipt = await this.api.post(
        this.hotel(),
        this.stay().id,
        request.key,
        request.payment,
      );
      if (this.lifecycle.destroyed) return;
      this.pending.set(null);
      this.uncertain.set(false);
      this.selected.set(receipt.id);
      this.toast.show('success', 'Payment recorded.');
      await this.refresh();
    } catch (error) {
      if (this.lifecycle.destroyed) return;
      if (
        error instanceof HttpErrorResponse &&
        [400, 401, 403, 404, 409, 422].includes(error.status)
      ) {
        this.pending.set(null);
        this.uncertain.set(false);
        if (error.status === 403 || error.status === 404) this.bill.set(null);
        else if (error.status !== 401) await this.refresh(true);
      } else {
        // The server may have committed. Retry the exact payload and key.
        this.uncertain.set(true);
      }
    } finally {
      this.busy.set(false);
      if (!this.lifecycle.destroyed) this.writing.emit(false);
    }
  }
}
