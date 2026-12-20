import { TooltipOwner } from './tooltip-owner';
import {
  Directive,
  ElementRef,
  inject,
  input,
  effect,
  afterNextRender,
  DestroyRef,
  signal,
} from '@angular/core';
import { Tooltip } from 'primeng/tooltip';

@Directive({
  selector: '[spClamp]',
  hostDirectives: [Tooltip, TooltipOwner],
  host: {
    'data-clamp': '',
    '[class.line-clamp-1]': 'lines()===1',
    '[class.line-clamp-2]': 'lines()===2',
    '[attr.tabindex]': 'focusable()?0:null',
    '[textContent]': 'text()',
  },
})
export class Clamp {
  readonly text = input.required<string>({ alias: 'spClamp' });
  readonly lines = input<1 | 2>(1);
  readonly focusable = signal(false);
  private el = inject(ElementRef<HTMLElement>).nativeElement;
  private tip = inject(Tooltip);
  constructor() {
    const destroy = inject(DestroyRef);
    effect(() => {
      this.tip.setOption({
        tooltipLabel: this.text(),
        tooltipEvent: 'both',
        showOnEllipsis: true,
        tooltipPosition: 'top',
        showDelay: 180,
        tooltipStyleClass: 'sp-overflow-tip',
        escape: true,
      });
    });
    afterNextRender(() => {
      if (this.el.closest('button,a') || typeof ResizeObserver === 'undefined') return;
      const measure = () => this.focusable.set(this.tip.hasEllipsis());
      const size = new ResizeObserver(measure);
      size.observe(this.el);
      const content = new MutationObserver(measure);
      content.observe(this.el, { childList: true, characterData: true, subtree: true });
      destroy.onDestroy(() => {
        size.disconnect();
        content.disconnect();
      });
    });
  }
}
