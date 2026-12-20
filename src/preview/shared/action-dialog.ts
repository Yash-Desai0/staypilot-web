import { Component, ElementRef, inject, effect, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DeskActions } from '../core/desk-actions.service';
import { HotelStore } from '../core/hotel.store';
import { day } from '../data/fixtures';
import { money } from '../utils/stay';
import { MoneyPipe } from './money.pipe';
import { Button } from './button';
import { Input } from './input';
@Component({
  selector: 'sp-action-dialog',
  imports: [FormsModule, Button, Input, MoneyPipe],
  templateUrl: './action-dialog.html',
})
export class ActionDialog {
  readonly methods = ['Cash', 'UPI'] as const;
  readonly a = inject(DeskActions);
  readonly store = inject(HotelStore);
  readonly day = day;
  readonly money = money;
  private modal = viewChild.required<ElementRef<HTMLDialogElement>>('modal');
  constructor() {
    effect(() => {
      const dialog = this.modal().nativeElement;
      if (this.a.visible()) dialog.showModal();
      else dialog.close();
    });
  }
}
