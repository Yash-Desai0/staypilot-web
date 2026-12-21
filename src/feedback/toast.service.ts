import { Injectable, signal, OnDestroy } from '@angular/core';
export type Severity = 'success' | 'error';
interface Toast {
  severity: Severity;
  message: string;
}
@Injectable({ providedIn: 'root' })
export class ToastService implements OnDestroy {
  private active = signal<Toast | null>(null);
  readonly current = this.active.asReadonly();
  private queue: Toast[] = [];
  private count = signal(0);
  readonly pending = this.count.asReadonly();
  private timer?: ReturnType<typeof setTimeout>;
  private epoch = 0;
  get scope() {
    return this.epoch;
  }
  show(severity: Severity, text: string) {
    const message = text.trim().replace(/\s+/g, ' ');
    const matches = (item: Toast | null) => item?.severity === severity && item.message === message;
    if (!message || matches(this.current()) || this.queue.some(matches)) return;
    this.queue.push({ severity, message });
    if (!this.current()) this.dismiss();
    else this.count.set(this.queue.length);
  }
  pause() {
    clearTimeout(this.timer);
  }
  resume() {
    this.pause();
    const toast = this.current();
    if (toast)
      this.timer = setTimeout(() => this.dismiss(), toast.severity === 'error' ? 8000 : 4500);
  }
  dismiss() {
    this.active.set(this.queue.shift() ?? null);
    this.count.set(this.queue.length);
    this.resume();
  }
  dismissSuccesses() {
    this.queue = this.queue.filter((item) => item.severity !== 'success');
    if (this.current()?.severity === 'success') this.dismiss();
    else this.count.set(this.queue.length);
  }
  clear() {
    this.epoch++;
    this.dismissAll();
  }
  dismissAll() {
    this.queue = [];
    this.dismiss();
  }
  ngOnDestroy() {
    this.clear();
  }
}
