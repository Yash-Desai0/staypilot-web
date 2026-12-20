import { Component } from '@angular/core';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { Button } from './button';
@Component({
  selector: 'sp-confirmations',
  imports: [ConfirmDialogModule, Button],
  template: ` <p-confirmdialog
    appendTo="body"
    styleClass="sp-confirm"
    [closable]="false"
    [draggable]="false"
    [closeOnEscape]="true"
    defaultFocus="reject"
  >
    <ng-template #headless let-item let-accept="onAccept" let-reject="onReject">
      <div class="frame confirm-content">
        <div class="frame-head">
          <h2 id="confirmation-heading">{{ item.header }}</h2>
          <button spButton label="Close confirmation" icon="times" (click)="reject()"></button>
        </div>
        <div class="frame-body">
          <p>{{ item.message }}</p>
        </div>
        <div class="frame-foot">
          <button spButton (click)="reject()">Cancel</button>
          <button
            spButton
            class="primary"
            [class.danger]="item.header === 'Reset preview'"
            (click)="accept()"
          >
            {{ item.acceptLabel || 'Confirm' }}
          </button>
        </div>
      </div></ng-template
    ></p-confirmdialog
  >`,
})
export class Confirmations {}
