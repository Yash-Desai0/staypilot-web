import { Clamp } from '../shared/clamp';
import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { ToastService } from './toast.service';
@Component({
  imports: [Clamp],
  selector: 'sp-toast-host',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './toast-host.scss',
  template: ` @if (toasts.current(); as toast) {
    <div
      class="toast"
      [class.failure]="toast.severity === 'error'"
      (mouseenter)="toasts.pause()"
      (mouseleave)="toasts.resume()"
      (focusin)="toasts.pause()"
      (focusout)="toasts.resume()"
    >
      <span class="symbol" aria-hidden="true">{{ toast.severity === 'error' ? '!' : '✓' }}</span>
      <div class="copy">
        <strong>{{ toast.severity === 'error' ? 'Error' : 'Success' }}</strong>
        <div
          [attr.role]="toast.severity === 'error' ? 'alert' : 'status'"
          aria-atomic="true"
          [spClamp]="toast.message"
          [lines]="2"
        ></div>
        @if (toasts.pending()) {
          <div class="pending">
            <span>{{ toasts.pending() }} waiting</span>
            <button class="clear-all" type="button" (click)="toasts.dismissAll()">Dismiss all</button>
          </div>
        }
      </div>
      <button type="button" aria-label="Dismiss notification" (click)="toasts.dismiss()">×</button>
    </div>
  }`,
})
export class ToastHost {
  readonly toasts = inject(ToastService);
}
