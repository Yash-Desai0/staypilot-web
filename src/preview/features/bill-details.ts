import { Component, inject, input, output } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Receipt } from '../models/billing';
import { Stay } from '../models/hotel';
import { Button } from '../shared/button';
import { MoneyPipe } from '../shared/money.pipe';
import { DeskActions } from '../core/desk-actions.service';
import { nights } from '../utils/stay';

@Component({
  selector: 'sp-bill-details',
  imports: [DatePipe, MoneyPipe, Button],
  templateUrl: './bill-details.html',
  styleUrl: './bill-details.scss',
})
export class BillDetails {
  readonly paying = output<Stay>();
  readonly stay = input.required<Stay>();
  readonly receipts = input.required<Receipt[]>();
  readonly viewReceipt = output<Receipt>();
  readonly actions = inject(DeskActions);
  readonly nights = nights;
}
