import { toSignal } from '@angular/core/rxjs-interop';
import { interval, map } from 'rxjs';

export function urgency(dueAt: string | null, now: number) {
  if (!dueAt) return '';
  const remaining = Date.parse(dueAt) - now;
  return remaining <= 0 ? 'Arrival due' : remaining <= 3600000 ? 'Due within 1h' : '';
}

export function arrivalClock() {
  return toSignal(interval(15000).pipe(map(() => Date.now())), { initialValue: Date.now() });
}
