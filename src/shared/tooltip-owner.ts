import { Directive, DestroyRef, inject, Injectable } from '@angular/core';
import { Tooltip } from 'primeng/tooltip';

@Injectable({ providedIn: 'root' })
class ActiveTooltip {
  current?: Tooltip;
}

// A dialog may restore focus to a control while the pointer is already on another target.
@Directive({
  selector: '[spTooltipOwner]',
  host: { '(mouseenter)': 'claim()', '(focus)': 'claim()', '(touchstart)': 'claim()' },
})
export class TooltipOwner {
  private readonly active = inject(ActiveTooltip);
  private readonly tip = inject(Tooltip);
  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.active.current === this.tip) this.active.current = undefined;
    });
  }
  claim() {
    if (this.active.current === this.tip) return;
    this.active.current?.deactivate();
    this.active.current = this.tip;
  }
}
