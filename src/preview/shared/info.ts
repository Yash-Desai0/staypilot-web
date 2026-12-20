import { Component, input } from '@angular/core';
import { Button } from './button';
@Component({
  selector: 'sp-info',
  imports: [Button],
  template: ` <button
      spButton
      type="button"
      class="plain info"
      icon="info-circle"
      [label]="'About ' + title()"
      [hint]="text()"
      (click)="help.showModal()"
    ></button>
    <dialog #help [attr.aria-label]="'About ' + title()" class="frame">
      <div class="frame-head">
        <h2>{{ title() }}</h2>
        <button spButton label="Close help" icon="times" type="button" (click)="help.close()"></button>
      </div>
      <div class="frame-body">
        <p>{{ text() }}</p>
      </div>
      <div class="frame-foot">
        <button spButton class="primary" type="button" (click)="help.close()">Got it</button>
      </div>
    </dialog>`,
})
export class Info {
  readonly text = input.required<string>();
  readonly title = input.required<string>();
}
