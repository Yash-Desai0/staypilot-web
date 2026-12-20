import { Tooltip } from 'primeng/tooltip';
import { inject, effect } from '@angular/core';
import { Component, input } from '@angular/core';
@Component({
  selector: 'button[spButton]',
  hostDirectives: [Tooltip],
  template: `@if (icon()) {
      <span [class]="'pi pi-' + icon()" aria-hidden="true"></span>
    }
    <ng-content />`,
  host: {
    '[class.icon-only]': '!!label()',
    '[attr.aria-label]': 'label()||name()||null',
  },
})
export class Button {
  private tip = inject(Tooltip);
  constructor() {
    this.tip.setOption({
      tooltipEvent: 'both',
      tooltipPosition: 'bottom',
      showDelay: 300,
      tooltipStyleClass: 'sp-tip',
    });
    effect(() =>
      this.tip.setOption({ tooltipLabel: this.hint() || this.label() || this.name() || null }),
    );
  }
  readonly name = input('');
  readonly hint = input('');
  readonly icon = input('');
  readonly label = input('');
}
