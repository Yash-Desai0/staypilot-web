import { Component, input } from '@angular/core';
@Component({
  selector: 'button[spButton]',
  template: `@if (icon()) {
      <span [class]="'pi pi-' + icon()" aria-hidden="true"></span>
    }
    <ng-content />`,
  host: {
    '[class.icon-only]': '!!label()',
    '[attr.aria-label]': 'label()||name()||null',
    '[attr.title]': 'label()||hint()||name()||null',
  },
})
export class Button {
  readonly name = input('');
  readonly hint = input('');
  readonly icon = input('');
  readonly label = input('');
}
