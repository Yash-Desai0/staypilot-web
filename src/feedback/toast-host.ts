import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { ToastService } from './toast.service';
@Component({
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
        <div [attr.role]="toast.severity === 'error' ? 'alert' : 'status'" aria-atomic="true">
          {{ toast.message }}
        </div>
      </div>
      <button type="button" aria-label="Dismiss notification" (click)="toasts.dismiss()">×</button>
    </div>
  }`,
})
export class ToastHost {
  readonly toasts = inject(ToastService);
}
