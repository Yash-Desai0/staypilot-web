import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Button } from '../shared/button';
import { MoneyPipe } from '../shared/money.pipe';
import { HotelStore } from '../core/hotel.store';
import { Receipt } from '../models/billing';

@Component({
  selector: 'sp-receipt',
  imports: [DatePipe, Button, MoneyPipe],
  templateUrl: './receipt.html',
  styleUrl: './receipt.scss',
})
export class ReceiptDialog {
  readonly store = inject(HotelStore);
  readonly modal = viewChild.required<ElementRef<HTMLDialogElement>>('modal');
  receipt?: Receipt;
  open(receipt: Receipt) {
    this.receipt = receipt;
    this.modal().nativeElement.showModal();
  }
  print() {
    window.print();
  }
}
